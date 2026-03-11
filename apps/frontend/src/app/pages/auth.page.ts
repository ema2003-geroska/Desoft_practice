import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthApiService } from '../core/auth-api.service';
import { CommonModule } from '@angular/common';

@Component({
 standalone:true,
 selector:'app-auth',
 imports:[CommonModule],
 template:`

<div class="authPage">

<h1>My Polls</h1>

<div class="card">

<input placeholder="Email"
 [value]="email()"
 (input)="email.set($any($event.target).value)"/>

<input type="password"
 placeholder="Password"
 [value]="password()"
 (input)="password.set($any($event.target).value)"/>

<div class="buttons">

<button (click)="login()">Login</button>

<button class="ghost" (click)="register()">Register</button>

</div>

@if(error()){
<p class="error">{{error()}}</p>
}

</div>

</div>
`,
styles:[`
.authPage{
min-height:100vh;
display:flex;
align-items:center;
justify-content:center;
}

.card{
width:360px;
padding:24px;
border-radius:20px;
background:rgba(255,255,255,0.06);
border:1px solid rgba(255,255,255,0.14);
}

input{
width:100%;
margin-bottom:12px;
padding:10px;
border-radius:10px;
border:1px solid rgba(255,255,255,0.2);
}

.buttons{
display:flex;
gap:10px;
}

button{
flex:1;
padding:10px;
border-radius:10px;
font-weight:800;
}

.ghost{
background:transparent;
}

.error{
color:#ff5c7a;
}
`]
})
export class AuthPage{

email=signal('');
password=signal('');
error=signal<string|null>(null);

constructor(
private api:AuthApiService,
private router:Router
){}

async login(){

 try{

 const res = await this.api.login(
  this.email(),
  this.password()
 );

 localStorage.setItem('token',res.token);

 this.router.navigate(['/dashboard']);

 }catch(e:any){
 this.error.set(e.message);
 }

}

async register(){

 try{

 const res = await this.api.register(
  this.email(),
  this.password()
 );

 localStorage.setItem('token',res.token);

 this.router.navigate(['/dashboard']);

 }catch(e:any){
 this.error.set(e.message);
 }

}

}