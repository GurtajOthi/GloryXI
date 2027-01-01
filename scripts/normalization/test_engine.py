import unittest
import tempfile
import json
from pathlib import Path
from datetime import date
from evidence import MIN
from metrics import sample, percentile, describe, qualifies, evaluate, comparable
from forecast import blocks, predict, role_of
from run import activate, digest, write


def game(day=1,**stats):
    return dict(date=f'2026-10-{day:02}',season='2026/2027',grid='CM',starter=True,
                flags=[],keeper='outfield',stats={MIN:90,**stats})


class Engine(unittest.TestCase):
    def test_midranks(self):
        a=[0]*18+[1,10000]
        self.assertEqual(percentile(a,0),45)
        self.assertEqual(percentile(a,0,True),55)
        self.assertIsNone(percentile(a[:-1],1))
        self.assertIsNone(percentile([0]*20,0))
        self.assertEqual(describe(a)['mad'],0)
        self.assertNotIn('p99',describe(a))
        self.assertFalse(comparable(dict(n=4),dict(n=5)))

    def test_exposure(self):
        self.assertIsNone(sample([game()],'goals')['raw'])
        self.assertEqual(sample([game(goals=0)],'goals')['raw'],0)
        self.assertIsNone(sample([game(shotGoals=0,attempts=0)],'conversion')['raw'])
        self.assertIsNone(sample([game(shotGoals=2,attempts=1)],'conversion')['raw'])
        self.assertIsNone(sample([dict(game(total_shots=5),flags=['shot count conflict'])],'total_shots')['raw'])
        self.assertFalse(qualifies(sample([game(goals=4)],'goals'),'goals'))

    def test_keep_roles_separate(self):
        g=game(faced=10,verifiedSaves=9)
        self.assertIsNone(sample([g],'stopping')['raw'])
        g['keeper']='specialist'
        self.assertEqual(sample([g],'stopping')['raw'],90)
        self.assertIsNone(sample([g],'goals')['raw'])
        g['keeper']='exception'
        self.assertIsNone(sample([g],'stopping')['raw'])

    def test_shrinkage(self):
        xs=list(range(40))
        dist=dict(describe(xs),stability=.7)
        def estimate(n):
            return evaluate(sample([game(shotGoals=1,attempts=5)]*n,'conversion'),'conversion',dist,xs,False)
        self.assertIsNone(estimate(1)['rank'])
        self.assertLess(estimate(1)['weight'],estimate(20)['weight'])
        self.assertEqual(estimate(20)['confidence'],'high')
        self.assertEqual(estimate(20),estimate(20))

    def test_train_only(self):
        games=[dict(game(),season='2025/2026',date='2026-05-01',club='A')]
        games+=[dict(game(d,goals=int(d==1)),club='B') for d in range(1,7)]
        games+=[dict(game(goals=99),date='2026-11-01',grid='ST'),dict(game(),date='2026-12-02')]
        old,now,test=blocks(games,'2026-11')
        self.assertEqual((len(old),len(now),len(test)),(1,6,1))
        self.assertEqual(role_of(now),'CM')
        self.assertNotIn('fixed',predict(old,now,'goals',date(2026,11,1),0))
        old[0]['stats']['goals']=2
        result=predict(old,now,'goals',date(2026,11,1),0)
        self.assertAlmostEqual(result['fixed'],.3*2+.55)
        self.assertEqual(result['last5'],0)
        self.assertEqual(result['current'],1/6)
        self.assertEqual(result['opportunity'],3/7)

    def test_atomic_restore(self):
        with tempfile.TemporaryDirectory() as d:
            root=Path(d)
            for version in [1,2]:
                work=root/'stage'
                work.mkdir()
                write(work/'profile',dict(value=version))
                write(work/'manifest.json',dict(version=version,outputs={'profile':digest(work/'profile')}))
                key=digest(work/'manifest.json')
                work.rename(root/key)
                activate(root,key)
                if version==1:
                    first=key
            self.assertNotEqual(key,first)
            activate(root,first)
            write(root/key/'profile',{})
            with self.assertRaises(ValueError):
                activate(root,key)
            self.assertEqual(json.loads((root/'head.json').read_text())['key'],first)
