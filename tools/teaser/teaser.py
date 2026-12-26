#!/usr/bin/env python3.11
"""teaser.py  writes teaser.json, the list of all shots of the teaser. One bar is 2.5 s; every shot has .3 s to spare at its end."""
import json
S=[]
def two(p,t,q,u,T,f=None,g=None,**k):
    a=dict(t=0,pos=p,target=t);b=dict(t=T,pos=q,target=u)
    if f:a['fov']=f;b['fov']=g or f
    return dict(keys=[a,b],**k)
def add(id,**k):S.append(dict(id=id,**k))
opening=dict(ease='both',look={'shafts':0.0},keys=[
 dict(t=0,pos=[-400,1300,-98],target=[-160,70,-180],fov=40,hour=16.2,mist=-.31,air=.0),
 dict(t=5,pos=[-640,640,150],target=[-120,108,-70],fov=39,hour=16.9,mist=-.27,air=.15),
 dict(t=10.3,pos=[-338,178,98],target=[-30,151,-6],fov=38,hour=17.75,mist=-.14,air=.8)])
for n,x in dict(bare=dict(bare=True,to=9),lines=dict(bare=True,layer='lines',to=9.6),city={'from':4.8},mask={'layer':'mask','from':4.8,'to':9.6,'zero':5.2}).items():add('a-'+n,**opening,**x)
add('b-gable',hour=17.2,look={'mist':-.1},**two([-60,161.6,-1],[-38,167.0,7.4],[-57,163.6,4.5],[-38,167.4,8.6],2.8,17,14.5))
add('c-parthenon',rel=True,hour=17.2,look={'mist':-.1},**two([-70,4.0,-48.5],[-14,7.5,0],[-63,3.3,-46.6],[-10,8.4,.6],2.8,48))
add('d-maidens',rel=True,hour=16.4,look={'mist':-.1},**two([-36.4,4.4,-49.4],[-28.7,5.9,-59],[-32.6,4.2,-48.9],[-28.3,6.0,-59],5.3,28,27))
add('e-athena',rel=True,hour=8.2,look={'exposure':.92},ease='out',**two([14,3.0,-4.6],[-10,5.2,2.9],[4.0,3.6,-2.0],[-10,8.7,2.7],5.3,50))
# the exedra of the house of Kallias, from inside (5,3) looking along it
add('f-room',rel=True,hour=10.5,**two([-552.05,1.65,-432.06],[-544.6,1.95,-428.0],[-549.9,1.6,-430.9],[-544.4,2.05,-427.9],2.8,52))
add('g-garlands',rel=True,hour=9.5,look={'lens':.034,'focus':2.4},**two([-356.5,1.62,-476.5],[-358.1,1.4,-473],[-355.7,1.6,-476],[-358.1,1.4,-472.8],2.8,42))
add('g-assembly',rel=True,hour=9.6,look={'mist':-.1},**two([-640.6,2.7,-1.4],[-635.0,1.3,-22],[-639.2,2.05,-5.6],[-634.6,1.35,-23],2.8,46))
add('g-tripods',rel=True,hour=15.8,look={'lens':.026,'focus':7},**two([217.2,1.9,62.5],[219.6,2.2,44],[217.6,1.8,59.6],[219.7,2.15,43],2.8,46))
add('g-dipylon',rel=True,hour=16.2,look={'mist':-.1},**two([-712,6,-818],[-676,5,-786],[-706,4.2,-814],[-675,4.7,-784.5],2.8,44))
add('g-trireme',hour=7.0,look={'mist':-.12},**two([-5974,2.6,3763],[-5938,3.6,3790],[-5968,2.3,3766.5],[-5937,3.9,3789.5],2.8,36))
add('h-lykos',rel=True,hour=17,fov=46,look={'mist':-.12},walk=dict(path=[[-288,-371],[-255,-320]],gait='brisk'),keys=[dict(t=0,pos=[-290.86,1.75,-373.68],target=[-281.82,2.9,-360.71]),dict(t=5,pos=[-283.84,1.7,-363.09],target=[-275.31,3.1,-350.63])])
S.append({'id':'i-ride','hour':17.2,'fov':44,'with':True,'ride':{'path':[[-990,-885],[-950,-862],[-919,-845],[-850,-806]],'gait':'gallop'},'look':{'mist':-.12},'keys':[dict(t=0,pos=[-5.4,1.5,-2.6],target=[0,1.6,.9]),dict(t=2.8,pos=[-5.0,1.35,-1.4],target=[0,1.6,.9])]})
add('n-night',rel=True,hour=19.4,look={'lens':.026,'focus':8},**two([218,1.9,64.5],[222,2.5,48],[218.1,1.8,62.3],[221.8,2.5,46.5],2.8,48))
add('z-end',ease='out',hour=18.2,look={'mist':-.1},**two([-450,196,60],[-84,166,-112],[-610,240,48],[-60,178,-122],5.3,37))
json.dump(S,open('teaser.json','w'),indent=1)
