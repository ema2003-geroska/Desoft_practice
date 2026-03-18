import mongoose  from "mongoose";

const schema = new mongoose.Schema({
 userId:{type:String, required:true},
 pollId:{
  type: mongoose.Schema.Types.ObjectId,
  ref: 'Poll',
  required: true
}});

export const SavedPollModel = 
mongoose.model('SavedPoll',schema);