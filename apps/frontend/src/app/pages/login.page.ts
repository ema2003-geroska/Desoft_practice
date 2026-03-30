import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthApiService } from '../core/auth-api.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule} from '@angular/forms';

@Component({
 standalone:true,
 imports:[CommonModule, RouterModule, FormsModule],
 template:`
 <div class="pageCenter">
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

<div style="position:relative;">
  <input
    [type]="showPassword() ? 'text' : 'password'"
    placeholder="Password"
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
@if(formMessage()){
  <p class="error">{{ formMessage() }}</p>
}

<button type="button" class="backBtn" (click)="goBack()">
← Back
</button>

<button type="submit" [disabled]="loading() || !isFormValid()">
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
</div>
`,
styles:[`
.pageCenter{
min-height:100vh;
display:flex;
flex-direction:column;
align-items:center;
justify-content:center;
gap:20px;
padding:20px;
text-align:center;
}

.authHeader{
margin-bottom:10px;
}

.pulseLogo{
font-size:34px;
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
max-width:90%;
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

.error{
color:#ff5c7a;
font-size:13px;
}
`]
})
export class LoginPage{

email=signal('');
password=signal('');
error=signal<string|null>(null);
loading = signal(false);
showPassword = signal(false);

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
isFormValid = () => {
  return this.isValidEmail(this.email()) && this.password().length >= 6;
};

formMessage = () => {
  if (!this.email()) return 'Please enter your email';
  if (!this.isValidEmail(this.email())) return 'Invalid email format';

  if (!this.password()) return 'Please enter your password';
  if (this.password().length < 6) return 'Password must be at least 6 characters';

  return '';
};

goBack(){
    this.router.navigate(['/']);
}


}