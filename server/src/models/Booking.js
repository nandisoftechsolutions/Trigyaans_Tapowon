import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema({
 name:{type:String,required:true,trim:true,maxlength:80},
 email:{type:String,required:true,trim:true,lowercase:true,maxlength:120},
 phone:{type:String,required:true,trim:true,maxlength:20},
 preferredTime:{type:String,enum:['','Morning','Afternoon','Evening','Flexible'],default:''},
 message:{type:String,trim:true,maxlength:1000,default:''},
 consent:{type:Boolean,required:true,validate:v=>v===true},
 callType:{type:String,default:'45-minute discovery call'},
 status:{type:String,enum:['enquiry_received','payment_pending','paid','scheduled','cancelled'],default:'enquiry_received'}
},{timestamps:true});

export default mongoose.model('Booking',bookingSchema);
