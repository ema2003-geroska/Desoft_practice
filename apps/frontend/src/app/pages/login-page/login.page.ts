import { Component, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthApiService } from '../../core/auth-api.service';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule} from '@angular/forms';

@Component({
 standalone:true,
 imports:[CommonModule, RouterModule, FormsModule],
 templateUrl: './login.page.html',
  styleUrls: ['./login.page.css']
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