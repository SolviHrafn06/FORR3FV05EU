import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { CHECKPOINT, GOAL, LEDGES, STEP_DEPTH, STEP_HEIGHT } from './platformer.js';

const smooth = (v) => { const x = Math.min(1, Math.max(0, v)); return x*x*(3-2*x); };
const matte = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.7, ...more });
const green = matte(0x6ab85d), light = matte(0x93ce69), dark = matte(0x326b5b), cream = matte(0xffe5a0);
const orange = matte(0xe98a47), pupil = matte(0x172932,{roughness:.28}), white = matte(0xfff7dd);
const shale = [matte(0x414b59),matte(0x545d68),matte(0x626775)];
const grass = matte(0x6cb674), grassEdge = matte(0x3b765b), rootWood = matte(0x725040);
const checkpoint = matte(0x759bb5,{side:THREE.DoubleSide});
const gold = matte(0xffbe54,{roughness:.3,metalness:.28,emissive:0xc27627,emissiveIntensity:.42});
const gleam = new THREE.MeshBasicMaterial({color:0xffdb89,transparent:true,opacity:.7,depthWrite:false});
const ball = new THREE.SphereGeometry(1,16,12), rockGeo = new THREE.DodecahedronGeometry(1);
const hornGeo = new THREE.ConeGeometry(1,1,7);
const TAU = Math.PI*2;

function mesh(parent, geo, mat, x, y, z) {
  const m = new THREE.Mesh(geo,mat);
  m.position.set(x,y,z);
  parent.add(m);
  return m;
}
function pebble(parent,mat,x,y,z,rx,ry,rz,geo=ball) {
  const m = mesh(parent,geo,mat,x,y,z);
  m.scale.set(rx,ry,rz);
  return m;
}
function rounded(parent,mat,w,h,d,x,y,z,r=.008) {
  const m = mesh(parent,new RoundedBoxGeometry(w,h,d,2,Math.min(r,h*.48,d*.48)),mat,x,y,z);
  return m;
}
function limb(parent, x,y,z, mat, size) {
  const joint = new THREE.Group();
  joint.position.set(x,y,z);
  parent.add(joint);
  pebble(joint,mat,0,-size*.27,0,size*.29,size*.46,size*.29);
  pebble(joint,mat,size*.28,-size*.69,0,size*.53,size*.24,size*.35);
  for (const shift of [-1,1]) pebble(joint,cream,size*.65,-size*.7,size*.17*shift,size*.14,size*.096,size*.11);
  joint.children.slice(0,2).forEach(m=>{m.castShadow=true;});
  return joint;
}
function dinosaur(parent) {
  const root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tail = new THREE.Group();
  parent.add(root);root.add(body);body.add(head,tail);
  // Two-sided details let the same model turn without disappearing into the wall.
  const torso = pebble(body,green,-.015,.061,0,.053,.038,.027);
  torso.castShadow=true;
  pebble(body,cream,.002,.057,0,.038,.027,.027);
  pebble(body,green,.022,.083,0,.026,.033,.024);
  head.position.set(.024,.097,0);
  pebble(head,green,.012,.012,0,.034,.035,.027).castShadow=true;
  pebble(head,light,.035,-.001,0,.034,.019,.027);
  pebble(head,dark,.037,-.014,0,.027,.008,.022);
  pebble(head,cream,.039,-.017,0,.027,.006,.022);
  for(const side of [-1,1]){
    pebble(head,white,.014,.025,side*.024,.013,.017,.006);
    pebble(head,pupil,.019,.023,side*.029,.007,.011,.003);
    pebble(head,white,.021,.028,side*.031,.0028,.003,.001);
    pebble(head,dark,.059,.002,side*.018,.004,.003,.003);
    pebble(head,orange,.024,.002,side*.023,.009,.005,.004);
    for(let i=0;i<3;i++)pebble(body,dark,-.038+i*.011,.074+(i%2)*.009,side*.023,.005,.004,.003);
    const arm=pebble(body,light,.035,.064,side*.022,.017,.006,.006);
    arm.rotation.z=-.48;
  }
  tail.position.set(-.047,.062,0);
  const a=pebble(tail,green,-.021,.002,0,.038,.015,.018);
  a.rotation.z=-.16;
  const b=pebble(tail,light,-.054,.014,0,.027,.010,.011);
  b.rotation.z=-.38;
  for(let i=0;i<5;i++){
    const spike = pebble(body,orange,-.058+i*.014,.080+Math.sin(i*.65)*.019,0,.010,.019,.008,hornGeo);
    spike.rotation.z=.25;
  }
  const legs=[limb(body,-.020,.040,-.018,dark,.044),limb(body,-.015,.043,.019,green,.046)];
  return {root,body,head,tail,legs};
}
function fern(parent,x,y,z,flip){
  const clump=new THREE.Group();
  clump.position.set(x,y,z);
  parent.add(clump);
  const blades=[];
  for(let i=-2;i<=2;i++){
    const blade=pebble(clump,i%2?grass:light,i*.005, .014-Math.abs(i)*.003,0,.0036,.014-Math.abs(i)*.002,.0024);
    blade.rotation.z=i*.36*flip;
    blades.push(blade);
  }
  return clump;
}
function makeFlag(parent) {
  const pole=mesh(parent,new THREE.CylinderGeometry(.0024,.003,.074,8),rootWood,-.074,.037,.086);
  pole.castShadow=true;
  const flag=new THREE.Shape();
  flag.moveTo(0,.02);flag.lineTo(.046,.012);flag.lineTo(.032,.003);flag.lineTo(.046,-.007);flag.lineTo(0,-.008);flag.closePath();
  return mesh(parent,new THREE.ShapeGeometry(flag),checkpoint,-.072,.057,.086);
}
export function buildClimbScene() {
  const root = new THREE.Group();
  root.visible=false;
  const key=new THREE.DirectionalLight(0xffead1,2.35);
  key.position.set(-.38,.68,.9);
  key.castShadow=true;key.shadow.mapSize.set(512,512);
  Object.assign(key.shadow.camera,{left:-.76,right:.76,top:.86,bottom:-.76,near:.1,far:3});
  key.shadow.camera.updateProjectionMatrix();key.shadow.normalBias=.005;
  root.add(key,key.target);
  const fill=new THREE.DirectionalLight(0x9ee0ff,.85);
  fill.position.set(.54,.2,.43);root.add(fill);
  const shadow=mesh(root,new THREE.PlaneGeometry(1.45,1.35),new THREE.ShadowMaterial({opacity:.32}),0,0,.001);
  shadow.receiveShadow=true;
  const ferns=[];
  const ledges=LEDGES.map(({x,y,w},i)=>{
    const step=new THREE.Group();step.position.set(x,y,0);root.add(step);
    const base=rounded(step,shale[i%3],w,STEP_HEIGHT,STEP_DEPTH,0,-STEP_HEIGHT/2,STEP_DEPTH/2);
    base.castShadow=true;base.receiveShadow=true;
    rounded(step,grassEdge,w,.008,STEP_DEPTH,0,-.005,STEP_DEPTH/2,.002);
    rounded(step,i===GOAL?gold:grass,w*.99,.005,STEP_DEPTH*.97,0,-.0025,STEP_DEPTH/2,.002);
    for(let k=0;k<5;k++){
      const off=((k+.5)/5-.5)*w*.96;
      const stone=pebble(step,shale[(k+i+1)%3],off,-.02-(k%2)*.004,STEP_DEPTH*.83,w*.132,.017+(k%3)*.004,.027,rockGeo);
      stone.rotation.set(.18*(k%2),.39*k,.25*k);
    }
    for(const sign of [-1,1]){
      const off=sign*w*.41;
      ferns.push(fern(step,off,-.003,STEP_DEPTH*.84,sign));
      pebble(step,kSeed(i,sign)?grassEdge:grass,off,-.004,STEP_DEPTH-.005,.017,.006,.007);
    }
    return step;
  });
  function kSeed(i,s){return (i+s)%3===0;}
  const flag=makeFlag(ledges[CHECKPOINT]);
  const goal=ledges[GOAL];
  const nest=mesh(goal,new THREE.TorusGeometry(.035,.006,7,24),rootWood,0,.008,.077);
  nest.rotation.x=Math.PI/2;
  const eggShape=new THREE.SphereGeometry(1,24,18);
  const verts=eggShape.attributes.position;
  for(let i=0;i<verts.count;i++){
    const taper=1-verts.getY(i)*.20;
    verts.setXYZ(i,verts.getX(i)*taper,verts.getY(i),verts.getZ(i)*taper);
  }
  eggShape.computeVertexNormals();
  const egg=pebble(goal,gold,0,.058,.081,.022,.034,.022,eggShape);
  egg.castShadow=true;
  const sparks=Array.from({length:6},(_,i)=>pebble(goal,gleam,0,0,0,.0028,.004,.0028,hornGeo));
  const d=dinosaur(root);
  const contact=pebble(root,new THREE.MeshBasicMaterial({color:0x243344,transparent:true,opacity:.25,depthWrite:false}),0,0,.079,.051,.0015,.025);
  let last=null, squash=0, checkpointReached=false;
  return {
    root,
    setPreview(preview){shadow.visible=!preview;},
    update(g,progress,time) {
      ledges.forEach((step,i)=>{
        const t=smooth((progress-i*.064)/.46);
        step.visible=t>.001;
        step.scale.z=Math.max(.001,t);
        step.position.y=LEDGES[i].y-(1-t)*.025;
      });
      ferns.forEach((fern,i)=>{fern.rotation.z=Math.sin(time*2.6+i)*.085;});
      flag.rotation.y=Math.sin(time*4)*.16;
      const reached=g.checkpoint>=CHECKPOINT;
      if(reached!==checkpointReached){
        flag.material.color.setHex(reached?0xffc368:0x759bb5);checkpointReached=reached;
      }
      egg.visible=!g.won;
      egg.position.y=.056+Math.sin(time*3.6)*.009;
      egg.rotation.z=Math.sin(time*2)*.13;
      sparks.forEach((s,i)=>{
        const a=time*1.9+i*TAU/sparks.length;
        s.visible=!g.won;
        s.position.set(Math.cos(a)*.046,.061+Math.sin(a*1.9+i)*.027,.085+Math.sin(a)*.043);
        s.rotation.z=a;
      });
      if(last!==g){squash=0;last=g;d.root.userData.ground=g.ground;d.body.rotation.y=g.facing>0?0:Math.PI;}
      if(d.root.userData.ground===null&&g.ground!==null)squash=1;
      d.root.userData.ground=g.ground;
      squash*=.78;
      const show=smooth((progress-.57)/.39), moving=g.ground!==null&&Math.abs(g.vx)>.07;
      const stride=moving?Math.sin(time*22):0;
      d.root.visible=show>.001;
      d.root.position.set(g.x,g.y+(moving?Math.abs(stride)*.003:0),.086);
      d.root.scale.set(Math.max(.001,show)*(1+squash*.13),Math.max(.001,show)*(1-squash*.18),Math.max(.001,show));
      const target=g.facing>0?0:Math.PI;
      d.body.rotation.y+=(target-d.body.rotation.y)*.28;
      d.body.rotation.z=g.ground===null?Math.max(-.18,Math.min(.18,g.vy*.12))*g.facing:stride*.035;
      d.head.rotation.z=.035*Math.sin(time*(moving?11:3));
      d.tail.rotation.y=Math.sin(time*(moving?12:3.3))*.22;
      d.tail.rotation.z=Math.sin(time*4)*.09;
      d.legs.forEach((leg,i)=>{leg.rotation.z=g.ground===null?(i?.58:-.40):(i?stride:-stride)*.68;});
      contact.visible=show>.99&&g.ground!==null;
      contact.position.set(g.x,g.y+.001,.082);
    },
  };
}
