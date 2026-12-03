import { Router } from 'express';
import Booking from '../models/Booking.js';

const router=Router();
router.post('/',async(req,res,next)=>{
 try{
  const {name,email,phone,preferredTime='',message='',consent,callType}=req.body||{};
  if(typeof name!=='string'||name.trim().length<2||name.trim().length>80) return res.status(400).json({message:'Please enter a valid name.'});
  const emailOk=typeof email==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())&&email.length<=120;
  if(!emailOk) return res.status(400).json({message:'Please enter a valid email address.'});
  if(typeof phone!=='string'||! /^[0-9+() -]{8,20}$/.test(phone.trim())) return res.status(400).json({message:'Please enter a valid phone number.'});
  if(consent!==true) return res.status(400).json({message:'Please provide consent to be contacted.'});
  const allowed=['','Morning','Afternoon','Evening','Flexible'];
  if(!allowed.includes(preferredTime)) return res.status(400).json({message:'Please select a valid contact-time preference.'});
  const booking=await Booking.create({name:name.trim(),email:email.trim(),phone:phone.trim(),preferredTime,message:typeof message==='string'?message.slice(0,1000):'',consent:true,callType:typeof callType==='string'?callType:'45-minute discovery call'});
  res.status(201).json({message:'Enquiry received. This is not a paid or confirmed booking.',bookingId:booking._id});
 }catch(err){next(err);}
});
export default router;
