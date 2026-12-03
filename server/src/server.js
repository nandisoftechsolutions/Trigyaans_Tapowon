import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoose from 'mongoose';
import bookingRoutes from './routes/bookings.js';

const app = express();
app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN?.split(',') || 'http://localhost:5173' }));
app.use(express.json({ limit: '20kb' }));
app.use('/api/', rateLimit({ windowMs: 15 * 60 * 1000, limit: 100, standardHeaders: 'draft-7', legacyHeaders: false }));

app.get('/api/health', (_req,res)=>res.json({status:'ok',service:'trigyaans-tapowon-api'}));
app.use('/api/bookings', bookingRoutes);
app.use((err,_req,res,_next)=>{ console.error(err); res.status(500).json({message:'Something went wrong. Please try again.'}); });

const port=process.env.PORT || 5000;
if(process.env.MONGODB_URI){
 mongoose.connect(process.env.MONGODB_URI)
  .then(()=>{console.log('MongoDB connected');app.listen(port,()=>console.log(`API listening on ${port}`));})
  .catch(err=>{console.error('MongoDB connection failed:',err.message);process.exit(1);});
}else{
 console.error('MONGODB_URI is missing. Copy .env.example to .env and configure it.');
 process.exit(1);
}
