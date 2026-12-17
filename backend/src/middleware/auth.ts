import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { env } from '../config/env';
import { User } from '../models/User';
export interface AuthRequest extends Request { userId?: string; }
export async function requireAuth(req: AuthRequest,res: Response,next: NextFunction): Promise<void> {
 const header=req.headers.authorization;
 if(!header?.startsWith('Bearer ')){res.status(401).json({error:'Authentication required'});return;}
 let id:string;
 try{
   const payload=jwt.verify(header.slice(7),env.jwtSecret,{algorithms:['HS256']});
   if(typeof payload==='string'||typeof payload.userId!=='string'||!mongoose.isValidObjectId(payload.userId))throw new Error('Invalid identity');
   id=payload.userId;
 }catch{res.status(401).json({error:'Invalid or expired token'});return;}
 try {
   if(!await User.exists({_id:id})){res.status(401).json({error:'Account no longer exists'});return;}
   req.userId=id;next();
 }catch(error){next(error);}
}
