// Joins the living sward to the running city.
import {createGrassField} from './grass-field.js';
import {onSeason} from '../world/green-ground.js';
import {grassGround} from './grass-ground.js';
import {WEATHER_UNIFORMS} from '../core/weather_system.js';

export function growSward({engine,vacant,...ground}){
  const field=createGrassField({root:engine.worldRoot,origin:engine.origin,wind:WEATHER_UNIFORMS.windStrength,
    sample:grassGround({...ground,vacant})});
  onSeason(()=>field.chart.refresh());
  engine.onUpdate((time,dt)=>field.update(engine.camera,time,dt,ground.heightAt));
  field.ground={...ground,vacant};
  return field;
}
