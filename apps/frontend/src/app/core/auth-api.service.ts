import { Injectable } from '@angular/core';

const API='/api/auth';

@Injectable({providedIn:'root'})
export class AuthApiService{

 async login(email:string,password:string){

  const res = await fetch('http://localhost:3000/api/auth/login',{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify({email,password})
  });

  if(!res.ok) throw new Error('Login failed');

  return res.json();
 }

async register(email: string, password: string) {

 const res = await fetch('http://localhost:3000/api/auth/register', {
   method: 'POST',
   headers: { 'Content-Type': 'application/json' },
   body: JSON.stringify({ email, password })
 });

 if (!res.ok) {
   throw new Error('Register failed');
 }

 return res.json();
}

async savePoll(pollId:string){

 const token = localStorage.getItem('token');

 const res = await fetch(
   `http://localhost:3000/api/polls/save/${pollId}`,
   {
     method:'POST',
     headers:{
       'Content-Type':'application/json',
       'Authorization':`Bearer ${token}`
     }
   }
 );

 if(!res.ok){
   throw new Error('Failed to save poll');
 }

 return res.json();

}

}