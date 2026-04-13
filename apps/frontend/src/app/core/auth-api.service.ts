import { Injectable } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class AuthApiService {
private API = `http://${window.location.hostname}:3000/api`;
async login(email:string,password:string){

const res = await fetch(`${this.API}/auth/login`,{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({email,password})
});

if(!res.ok){
throw new Error('Login failed');
}

const data = await res.json();

localStorage.setItem('token',data.token);

return data;

}

async register(email:string,password:string){

const res = await fetch(`${this.API}/auth/register`,{
method:'POST',
headers:{'Content-Type':'application/json'},
body:JSON.stringify({email,password})
});

if(!res.ok){
throw new Error('Register failed');
}

const data = await res.json();

localStorage.setItem('token',data.token);

return data;

}

async savePoll(pollId:string){

const token = localStorage.getItem('token');

const res = await fetch(`${this.API}/polls/save/${pollId}`,{
method:'POST',
headers:{
'Content-Type':'application/json',
'Authorization':`Bearer ${token}`
}
});

if(!res.ok){
throw new Error('Failed to save poll');
}

return res.json();

}

getUserEmail(): string | null {
  const token = localStorage.getItem('token');
  if (!token) return null;

  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.email;
  } catch {
    return null;
  }
}
getCurrentUser(){
  const token = localStorage.getItem('token');
  if(!token) return null;

  try{
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload; // contains email if your backend includes it
  }catch{
    return null;
  }
}

isLoggedIn(){
return !!localStorage.getItem('token');
}

logout(){
localStorage.removeItem('token');
}

}