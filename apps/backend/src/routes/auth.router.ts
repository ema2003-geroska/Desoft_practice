import { Router } from 'express';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { UserModel } from '../models/user.model';
import { authMiddleware } from '../middleware/auth.middleware';
import { PollModel } from '../models/poll.model';
import { VoteModel } from '../models/vote.model';

const router = Router();

const JWT_SECRET = 'pulselive_secret';

router.post('/register', async (req,res)=>{

 const {email,password} = req.body;

 const existing = await UserModel.findOne({email});

 if(existing){
  return res.status(400).json({message:'User already exists'});
 }

 const hashed = await bcrypt.hash(password,10);

 const user = await UserModel.create({
  email,
  password:hashed
 });

const token = jwt.sign(
  { 
    id: user._id,
    email: user.email   // 👈 ADD THIS
  },
  JWT_SECRET
);

 res.json({token});
});


router.post('/login', async (req,res)=>{

 const {email,password} = req.body;

 const user = await UserModel.findOne({email});

 if(!user){
  return res.status(400).json({message:'Invalid credentials'});
 }

 const valid = await bcrypt.compare(password,user.password);

 if(!valid){
  return res.status(400).json({message:'Invalid credentials'});
 }

 const token = jwt.sign(
  { 
    id: user._id,
    email: user.email  
  },
  JWT_SECRET
 );

 res.json({token});
});

router.get('/my-polls', authMiddleware, async (req:any,res)=>{

 const polls = await PollModel.find({
  createdBy:req.userId
 });

 const results = await Promise.all(

 polls.map(async(poll)=>{

  const votes = await VoteModel.countDocuments({
   pollId:poll._id
  });

  const participants = await VoteModel.distinct(
   'participantId',
   { pollId:poll._id }
  );

  return{
   ...poll.toObject(),
   totalVotes:votes,
   participants:participants.length
  };

 })

 );

 res.json(results);

});

export default router;
