import { Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthApiService } from '../../core/auth-api.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
@Component({
 standalone:true,
 imports:[CommonModule, RouterModule],
 templateUrl: './register.page.html',
  styleUrls: ['./register.page.css']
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