import jwt from 'jsonwebtoken';

const JWT_SECRET = 'pulselive_secret';

export function authMiddleware(req:any,res:any,next:any){

 const auth = req.headers.authorization;

 if(!auth) return res.status(401).send();

 const token = auth.split(' ')[1];

 try{

  const decoded:any = jwt.verify(token,JWT_SECRET);

  req.userId = decoded.id;

  next();

 }catch{
  res.status(401).send();
 }

}