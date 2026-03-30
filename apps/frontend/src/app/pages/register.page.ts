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

<h1 class="logo">PulseLive</h1>
<p class="subtitle">Live polls for meetings, classes and events</p>

<h2>Create Account</h2>

<div class="card">

<input
 placeholder="Enter a valid email"
 [value]="email()"
 (input)="email.set($any($event.target).value)"
 />

<div style="position:relative;">
  <input
    [type]="showPassword() ? 'text' : 'password'"
    placeholder="Enter password with at least 6 characters"
    [value]="password()"
    (input)="password.set($any($event.target).value)"
  />
  <span
  (click)="showPassword.set(!showPassword())"
  style="position:absolute; right:12px; top:50%; transform:translateY(-50%); cursor:pointer;"
>
  {{ showPassword() ? '🙈' : '👁️' }}
</span>
</div>

<div style="position:relative;">
  <input
    [type]="showConfirmPassword() ? 'text' : 'password'"
    placeholder="Confirm password"
    [value]="confirmPassword()"
    (input)="confirmPassword.set($any($event.target).value)"
  />
 <span
  (click)="showConfirmPassword.set(!showConfirmPassword())"
  style="position:absolute; right:12px; top:50%; transform:translateY(-50%); cursor:pointer;"
>
  {{ showConfirmPassword() ? '🙈' : '👁️' }}
</span>
</div>

@if(success()){
  <p class="success">{{ success() }}</p>
}

@if(formMessage()){
  <p class="error">{{ formMessage() }}</p>
}
<button class="backBtn" (click)="goBack()">← Back</button>

<button 
  (click)="register()"
  [disabled]="!isFormValid()">Register
</button>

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
flex-direction:column;
gap:20px;
text-align:center;
}

.authHeader{
margin-bottom:10px;
}

.pulseLogo{
font-size:32px;
font-weight:900;
background:linear-gradient(90deg,#7c5cff,#6fd3ff);
-webkit-background-clip:text;
-webkit-text-fill-color:transparent;
}

.tagline{
font-size:13px;
opacity:.7;
margin-top:4px;
}

.card{
width:360px;
padding:30px;
border-radius:20px;
background:rgba(255,255,255,0.06);
border:1px solid rgba(255,255,255,0.12);
backdrop-filter:blur(14px);
box-shadow:0 20px 60px rgba(0,0,0,0.45);
display:flex;
flex-direction:column;
gap:12px;
}

input{
width:100%;
padding:11px;
border-radius:10px;
border:1px solid rgba(255,255,255,0.2);
background:rgba(255,255,255,0.05);
color:white;
}

button{
width:100%;
padding:11px;
border-radius:10px;
font-weight:800;
background:#7c5cff;
border:none;
color:white;
cursor:pointer;
transition:.2s;
}

button:hover{
transform:translateY(-1px);
box-shadow:0 8px 20px rgba(124,92,255,0.4);
}

.backBtn{
background:none;
border:none;
font-weight:700;
cursor:pointer;
opacity:.8;
margin-bottom:5px;
}

.switch{
font-size:13px;
margin-top:10px;
}
.success{
  color:#22c55e;
  font-size:13px;
  font-weight:800;
}

.error{
color:#ff5c7a;
font-size:13px;
}
`]
})
export class RegisterPage{

email=signal('');
password=signal('');
confirmPassword = signal('');
error=signal<string|null>(null);
success = signal('');
showPassword = signal(false);
showConfirmPassword = signal(false);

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

try {
  await this.api.register(this.email(), this.password());
  this.success.set('Account created successfully. Please login.');

setTimeout(() => {
  this.router.navigate(['/auth/login']);
}, 4000);
} catch(e: any) {
  this.error.set(e?.message ?? 'Register failed');
}

}
isFormValid = () => {
  return (
    this.isValidEmail(this.email()) &&
    this.password().length >= 6 &&
    this.password() === this.confirmPassword()
  );
};

formMessage = () => {
  if (!this.email()) return 'Please enter your email';
  if (!this.isValidEmail(this.email())) return 'Invalid email format';

  if (!this.password()) return 'Please enter a password';
  if (this.password().length < 6) return 'Password must be at least 6 characters';

  if (!this.confirmPassword()) return 'Please confirm your password';
  if (this.password() !== this.confirmPassword()) return 'Passwords do not match';

  return '';
};

isValidEmail(email:string){
 return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

goBack(){
    this.router.navigate(['/']);
}
}