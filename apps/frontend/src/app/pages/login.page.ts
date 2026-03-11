import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthApiService } from '../core/auth-api.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
 standalone:true,
 imports:[CommonModule, RouterModule],
 template:`
 <div class="authHeader">

<div class="pulseLogo">PulseLive</div>

<p class="tagline">
Live polls for meetings, classes and events
</p>

<h1>Login</h1>

</div>
<form class="card" (ngSubmit)="login()">

<input
 placeholder="Enter your email"
 [value]="email()"
 (input)="email.set($any($event.target).value)"
/>

<input
 type="password"
 placeholder="Password"
 [value]="password()"
 (input)="password.set($any($event.target).value)"
/>

<button type="button" class="backBtn" (click)="goBack()">
← Back
</button>

<button type="submit">
Login
</button>

<p class="switch">
Don't have an account?
<a routerLink="/auth/register">Register</a>
</p>

@if(error()){
<p class="error">{{error()}}</p>
}

</form>
`,
styles:[`
.authPage{
min-height:100vh;
display:flex;
flex-direction:column;
align-items:center;
justify-content:center;
}

.card{
width:360px;
padding:28px;
border-radius:20px;
background:rgba(255,255,255,0.06);
border:1px solid rgba(255,255,255,0.12);
backdrop-filter:blur(14px);
box-shadow:0 20px 60px rgba(0,0,0,0.4);
}

input{
width:100%;
padding:10px;
margin-bottom:12px;
border-radius:10px;
border:1px solid rgba(255,255,255,0.2);
}

button{
width:100%;
padding:10px;
border-radius:10px;
font-weight:800;
background:#7c5cff;
border:none;
color:white;
}

.backBtn{
margin-bottom:15px;
background:none;
border:none;
font-weight:700;
cursor:pointer;
opacity:.8;
}
.authHeader{
text-align:center;
margin-bottom:20px;
}

.pulseLogo{
font-size:28px;
font-weight:900;
color:#7c5cff;
}

.tagline{
font-size:13px;
opacity:.7;
margin-top:4px;
margin-bottom:10px;
}
.switch{
margin-top:12px;
font-size:13px;
}

.error{
color:#ff5c7a;
}
`]
})
export class LoginPage{

email=signal('');
password=signal('');
error=signal<string|null>(null);

constructor(
private api:AuthApiService,
private route:ActivatedRoute,
public router:Router
){}
isValidEmail(email:string){
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}
async login(){

 try{

 const res = await this.api.login(
   this.email(),
   this.password()
 );

 localStorage.setItem('token',res.token);

 const redirect = this.route.snapshot.queryParamMap.get('redirect');

 if(redirect){
   this.router.navigateByUrl(redirect);
 }else{
   this.router.navigate(['/dashboard']);
 }

 }catch(e:any){
  this.error.set(e.message);
 }

}
goBack(){
    this.router.navigate(['/']);
}
}