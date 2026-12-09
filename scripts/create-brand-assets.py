"""Generate favicon fallbacks and the 1200×630 social card with Pillow."""
from PIL import Image,ImageDraw,ImageFont
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
INK='#2c2234';PURPLE='#7544d5';PEACH='#ffc4a5';CREAM='#fff7ed'
FONT='/System/Library/Fonts/Supplemental/Arial Bold.ttf'
def font(n):return ImageFont.truetype(FONT,n)
def mark(size=384):
 im=Image.new('RGBA',(384,384)); d=ImageDraw.Draw(im)
 d.rounded_rectangle((8,8,376,376),radius=80,fill=PURPLE,outline=INK,width=12)
 d.text((43,100),'h',font=font(183),fill=CREAM);d.text((244,100),'h',font=font(183),fill=CREAM)
 # Two visibly separated heart halves.
 d.ellipse((137,125,194,182),fill=PEACH);d.polygon([(139,155),(176,233),(190,246),(178,198),(204,175),(184,151)],fill=PEACH)
 d.ellipse((204,121,261,178),fill=PEACH);d.polygon([(214,146),(200,168),(222,193),(205,244),(256,168)],fill=PEACH)
 return im.resize((size,size),Image.Resampling.LANCZOS)
for n,name in [(32,'favicon-32.png'),(180,'apple-touch-icon.png')]:mark(n).save(ROOT/'public'/name)
mark(64).save(ROOT/'public/favicon.ico',sizes=[(16,16),(32,32),(48,48),(64,64)])
im=Image.new('RGB',(1200,630),CREAM);d=ImageDraw.Draw(im)
for y in range(10,630,18):
 for x in range(10,1200,18):d.ellipse((x,y,x+2,y+2),fill='#e8dded')
d.rounded_rectangle((39,39,1170,600),radius=30,fill=INK)
d.rounded_rectangle((27,27,1158,588),radius=30,fill='#e8dcfa',outline=INK,width=4)
im.paste(mark(75),(67,65),mark(75));d.text((164,78),'HEARTBREAK HOTEL',font=font(27),fill=INK)
d.text((65,188),'Bad at love?',font=font(78),fill=INK)
d.text((65,281),'Great company.',font=font(74),fill=PURPLE)
d.text((68,399),'Unpack your story. Find your people.',font=font(27),fill=INK)
d.rounded_rectangle((66,474,379,533),radius=12,fill=PURPLE,outline=INK,width=3)
d.text((88,490),'YOUR FEELINGS BELONG.',font=font(19),fill=CREAM)
# Hotel luggage label and friendly ghost: simple, legible at thumbnail size.
d.ellipse((850,158,1086,394),fill=PEACH,outline=INK,width=4)
d.rounded_rectangle((900,214,1037,398),radius=65,fill=CREAM,outline=INK,width=4)
d.polygon([(902,360),(902,419),(929,398),(954,419),(979,398),(1008,419),(1035,398),(1035,356)],fill=CREAM)
d.line([(902,360),(902,419),(929,398),(954,419),(979,398),(1008,419),(1035,398),(1035,356)],fill=INK,width=4)
d.ellipse((932,277,944,298),fill=INK);d.ellipse((986,277,998,298),fill=INK)
d.arc((950,306,980,330),0,180,fill=INK,width=4)
d.rounded_rectangle((837,436,1086,499),radius=10,fill='#deecaa',outline=INK,width=3)
d.text((863,454),'NO BAGGAGE FEES.',font=font(19),fill=INK)
d.polygon([(891,74),(896,90),(912,95),(896,100),(891,116),(886,100),(870,95),(886,90)],fill=PURPLE)
im.save(ROOT/'public/og-image.png',optimize=True)
print('Created social card and favicon fallbacks')
