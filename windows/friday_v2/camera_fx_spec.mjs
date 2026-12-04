// The names below are the effect names returned by this computer's Resolume /effects endpoint.
// Every preset uses a Video Router clip, so rendering stays inside Arena.
export const CAMERA_FX_SPEC={
 wall:[
  {key:'random',name:'FX Random Position',icon:'◈',effects:[],description:'Kamera springt als Bildfenster über die Wall.',defaults:{Transform:{Scale:35}}},
  {key:'multiply',name:'FX Camera Multiplication',icon:'▦',effects:['Grid Cloner'],description:'Zwei, vier oder neun Kamerafenster.',defaults:{GridCloner:{Columns:2,Rows:2,'Input Scale':44,Width:1,Height:1,'Random Shift':0}}},
  {key:'flying',name:'FX Flying Camera',icon:'➶',effects:[],description:'Fließende Bewegung, Zoom und leichte Rotation.',defaults:{Transform:{Scale:36}}},
  {key:'tunnel',name:'FX Camera Tunnel',icon:'◎',effects:['Infinite Zoom'],description:'Wiederholte Kamerabilder mit sanftem Zoom.',defaults:{Transform:{Scale:75},InfiniteZoom:{'Rotation Speed':0.08,Zoom:0.018,Range:2,Alpha:0.35,'Num Slices':4}}},
  {key:'slice',name:'FX Split & Slice',icon:'▥',effects:['Shift Glitch'],description:'Kontrollierte horizontale Bildverschiebungen.',defaults:{ShiftGlitch:{Opacity:0.26,Frequency:0.16,Horizontal:0.5,Vertical:0,Size:0.18}}},
 ],
 imag:[
  {key:'glitch',name:'FX Digital Glitch',icon:'⌁',effects:['Shift RGB','Shift Glitch'],description:'Kurze digitale Störungen für Drops.',defaults:{ShiftRGB:{Opacity:0.25,Distance:0.08,R:0.04,G:0,B:-0.04},ShiftGlitch:{Opacity:0.16,Frequency:0.18,Horizontal:0.5,Size:0.14}}},
  {key:'beatzoom',name:'FX Beat Zoom',icon:'⤢',effects:[],description:'Rhythmischer Zoom mit weicher Rückkehr.',defaults:{Transform:{Scale:100}}},
  {key:'mirror',name:'FX Mirror Kaleidoscope',icon:'◫',effects:['Mirror','Kaleidoscope'],description:'Symmetrische Kamerakomposition.',defaults:{Mirror:{Opacity:0.4,X:0.5,Y:0.5,'Flip X':true},Kaleidoscope:{Opacity:0.25,Angles:0.2,Rotation:0}}},
  {key:'echo',name:'FX Echo Trails',icon:'◌',effects:['Trails'],description:'Bewegungsnachziehen als bewusster Zeiteffekt.',defaults:{Trails:{Opacity:0.28,Feedback:0.34}}},
  {key:'shake',name:'FX Shake Distortion',icon:'≋',effects:['Distortion'],description:'Kurzer Bildstoß für Akzente.',defaults:{Distortion:{Opacity:0.3,Distort:0.08,Radius:0.55}}},
 ],
};
export const CAMERA_FX_TARGETS=Object.keys(CAMERA_FX_SPEC);
