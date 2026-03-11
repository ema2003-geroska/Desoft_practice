import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthApiService } from '../core/auth-api.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
@Component({
 standalone:true,
 imports:[CommonModule, RouterModule],
 template:`

<div class="authPage">

<h1>Create Account</h1>

<div class="card">

<input
 placeholder="Enter a valid email"
 [value]="email()"
 (input)="email.set($any($event.target).value)"
/>

<input
 type="password"
 placeholder="Enter password with at least 6 characters"
 [value]="password()"
 (input)="password.set($any($event.target).value)"
/>

<input
 type="password"
 placeholder="Confirm password"
 [value]="confirmPassword()"
 (input)="confirmPassword.set($any($event.target).value)"
/>

<button (click)="goBack()">← Back</button>
<button (click)="register()">Register</button>

<p class="switch">
Already have an account?
<a routerLink="/auth/login">Login</a>
</p>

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
border-radius:18px;
background:rgba(255,255,255,0.06);
border:1px solid rgba(255,255,255,0.12);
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

.switch{
margin-top:12px;
font-size:13px;
}

.error{
color:#ff5c7a;
}
`]
})
export class RegisterPage{

email=signal('');
password=signal('');
confirmPassword = signal('');
error=signal<string|null>(null);

constructor(
private api:AuthApiService,
public router:Router
){}

async register(){

 this.error.set(null);

 if(!this.isValidEmail(this.email())){
   this.error.set('Please enter a valid email address');
   return;
 }

 if(this.password().length < 6){
   this.error.set('Password must contain at least 6 characters');
   return;
 }

 if(this.password() !== this.confirmPassword()){
   this.error.set('Passwords do not match');
   return;
 }

 try{

  await this.api.register(
    this.email(),
    this.password()
  );

  // redirect to login after success
  this.router.navigate(['/auth']);

 }catch(e:any){
  this.error.set(e?.message ?? 'Register failed');
 }

}

isValidEmail(email:string){
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

goBack(){
    this.router.navigate(['/']);
}
}