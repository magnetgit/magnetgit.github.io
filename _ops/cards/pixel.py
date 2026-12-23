"""요트 로그라이크·주사위 원정대 카드 도트 그림. 게임 안 그림(배경·배·크라켄 = 요트 로그라이크 묶음의 RGA, 영웅·보스 = raid 묶음의 webp)을 꺼내 둔 폴더에서 합친다(README.md)."""
from PIL import Image,ImageDraw
import os
OUT=os.environ.get('CARD_OUT','/tmp/cards')
R='/tmp/rg/'
o=lambda f:Image.open(f).convert('RGBA')
def die(n,s=21,face='#fffaf0',sh='#d9cfb6',pip='#1b2a44'):
    im=Image.new('RGBA',(s,s));d=ImageDraw.Draw(im);K='#0f1626'
    d.rectangle((1,0,s-2,s-1),fill=K);d.rectangle((0,1,s-1,s-2),fill=K)
    d.rectangle((1,1,s-2,s-2),fill=face);d.rectangle((1,s-4,s-2,s-2),fill=sh);d.rectangle((s-3,1,s-2,s-2),fill=sh)
    a,b,c=3,8,13
    P={1:[(b,b)],2:[(a,a),(c,c)],3:[(a,a),(b,b),(c,c)],4:[(a,a),(c,a),(a,c),(c,c)],5:[(a,a),(c,a),(a,c),(c,c),(b,b)],6:[(a,a),(c,a),(a,b),(c,b),(a,c),(c,c)]}[n]
    for x,y in P:d.rectangle((x,y,x+3,y+3),fill='#c8382f' if n==1 else pip)
    return im
def up(im,p):im.convert('RGB').resize((im.width*4,im.height*4),0).save(p)

s=o(R+'bg_dusk.png');px=s.load()
def sprite(im,p,xy,sink=0):
    if sink:p=p.crop((0,0,p.width,p.height-sink))
    im.alpha_composite(p,xy)
def foam(im,x0,x1,y):
    for x in range(x0,x1):
        k=(x//3)%4
        if k!=3:im.putpixel((x,y+(k==1)),(255,214,138,255))
        if (x//5)%3==0:im.putpixel((x,y+3),(196,104,120,255))
K=o(R+'mon_kraken0.png');sprite(s,K,(138,46),6);foam(s,134,206,95)
sprite(s,o(R+'ship_explorer.png'),(30,55),0);foam(s,30,82,93)
for n,x,y in((5,74,32),(6,101,14),(1,115,44)):s.alpha_composite(die(n),(x,y))
up(s,OUT+'/rogue.png')
H=lambda i:o('/tmp/px/raid%03d.png'%i)
def raid(bg,boss,out,bx,heroes):
    s=o(R+'rbg_'+bg+'.png');d=ImageDraw.Draw(s);g=107
    def put(im,x,gy):
        w=im.width
        for r,q in((0,0),(1,3)):d.line((x+3+q,gy+r-1,x+w-4-q,gy+r-1),fill='#0f1626')
        s.alpha_composite(im,(x,gy-im.height))
    put(boss,bx,g+1)
    for i,x,dy in heroes:put(H(i),x,g+dy)
    s.alpha_composite(die(6),(100,24));s.alpha_composite(die(6),(76,16))
    s.alpha_composite(die(5),(52,28))
    up(s,out)
HS=[(3,18,0),(1,37,3),(140,58,1),(151,82,5)]
raid('forest',H(29),OUT+'/raid.png',130,HS)
