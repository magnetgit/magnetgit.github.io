import * as THREE from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
export const L=new GLTFLoader();
export function clipsFrom(js){const out={};for(const [n,c] of Object.entries(js.clips)){const times=Float32Array.from({length:c.n},(_,i)=>i/(c.n-1)*c.dur),tr=[];for(const [b,q] of Object.entries(c.q))tr.push(new THREE.QuaternionKeyframeTrack(b+'.quaternion',times,q));if(c.hips)tr.push(new THREE.VectorKeyframeTrack('hips.position',times,c.hips));const k=new THREE.AnimationClip(n,c.dur,tr);k.userData={loop:c.loop,face:c.face,rel:c.rel};out[n]=k}return out}
export function attach(root,wscene,sock){const b=root.getObjectByName(sock.bone);const old=b.getObjectByName('__weapon');if(old)b.remove(old);if(!wscene)return;const g=new THREE.Group();g.name='__weapon';g.position.fromArray(sock.pos);g.scale.setScalar(sock.scale||1);g.quaternion.fromArray(sock.quat);g.add(wscene);b.add(g)}
export function face(root,name){root.traverse(o=>{if(o.morphTargetDictionary){for(const k in o.morphTargetDictionary)if(k!=='hat')o.morphTargetInfluences[o.morphTargetDictionary[k]]=k===name?1:0}})}
// 동물별 옷 색 (따뜻한 산장 마을 색)
export const PAL={fox:{coat:0xd9483b,pants:0x2f3a55,gear:0xffc531,trim:0xfff3df},bear:{coat:0x2f7f6f,pants:0x4a3a33,gear:0xff8a3c,trim:0xfff3df},rabbit:{coat:0xf2a7b8,pants:0x5b6fae,gear:0xffffff,trim:0xffe27a},panda:{coat:0xf0b429,pants:0x30343f,gear:0xd9483b,trim:0xffffff},leopard:{coat:0x7a5cc4,pants:0x2b2f45,gear:0x8ff6ff,trim:0xffe27a},husky:{coat:0x2e6fd0,pants:0x39414f,gear:0xff8a3c,trim:0xffffff}};
export function tint(root,an){const p=PAL[an];if(!p)return;root.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms)if(p[m.name]!==undefined){m.color.setHex(p[m.name])}}})}
