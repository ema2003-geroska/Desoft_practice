import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthApiService } from '../../core/auth-api.service';
import { CommonModule } from '@angular/common';

@Component({
 standalone:true,
 selector:'app-auth',
 imports:[CommonModule],
 templateUrl: './auth.page.html',
 styleUrls: ['./auth.page.css']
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