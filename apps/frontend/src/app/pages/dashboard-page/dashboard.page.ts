import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { Router } from '@angular/router';
import { AuthApiService } from '../../core/auth-api.service';
import { PollApiService } from '../../core/poll-api.service';

@Component({
 standalone: true,
 imports: [CommonModule],
 templateUrl: './dashboard.page.html',
  styleUrls: ['./dashboard.page.css']
})
export class DashboardPage implements OnInit {

polls = signal<any[]>([]);
loading = signal(true);

showConfirm = signal(false);
confirmType = signal<'logout' | 'exit' | 'delete' | null>(null);
confirmMessage = signal('');

deleteId = signal<string | null>(null);
hoveredIndexMap: Record<string, number | null> = {};
userEmail ='';
pollDeletedMessage = signal(''); 

constructor(
  private router: Router,
  private authApi: AuthApiService,
  private pollApi: PollApiService
){}

async ngOnInit(){

 const data = await this.pollApi.getMyPolls();

 this.polls.set(data.polls);

 // ✅ GET EMAIL FROM TOKEN
 const user = this.authApi.getCurrentUser();
 this.userEmail = this.authApi.getUserEmail() || 'User';
 this.loading.set(false);

 this.renderCharts();
}

// NAVIGATION
viewPoll(poll: any) {
  const code = poll.sessionCode;
  const pollId = poll._id;

  this.router.navigate(['/presenter', poll.sessionCode], {
    queryParams: { pollId: poll._id }
  });
}

// PROGRESS %
getPercentage(votes:number,total:number){
 if(!total) return 0;
 return (votes/total)*100;
}

// CHARTS (dashboard preview)
renderCharts(){

 setTimeout(()=>{

  for(const poll of this.polls()){

    // ✅ DEFINE IT HERE
    const maxVotes = Math.max(
      ...poll.options.map((o:any)=>o.votes || 0),
      1
    );

    const canvas = document.getElementById(
      `chart-${poll._id}`
    ) as HTMLCanvasElement;

    if(!canvas) continue;

    new Chart(canvas,{
      type:'bar',
      data:{
        labels: poll.options.map((o:any)=>o.text),
        datasets:[{
          data: poll.options.map((o:any)=>{
           const v = o.votes || 0;
         return v === 0 ? 0.08 : v; // 👈 small visible bar
}),
          backgroundColor: [
            '#ef4444','#3b82f6','#22c55e','#f59e0b','#a855f7',
            '#06b6d4','#f97316','#14b8a6','#e11d48','#84cc16'
          ],
          borderRadius:6,
          barPercentage:0.6,
          categoryPercentage:1.0
        }]
      },
      options:{
        plugins:{ 
          legend:{ display:false },
          tooltip:{ enabled:false }
        },
        onHover: (event:any, elements:any[])=>{
  const e = event.native || event;

  if(elements.length){
    const index = elements[0].index;
    const opt = poll.options[index];

    this.showChartPopup(e, opt);
  }else{
    // small delay prevents flicker
    setTimeout(()=>this.hideChartPopup(), 100);
  }
},
        scales:{
          y:{ 
            display:false,
            beginAtZero:true,
            suggestedMax: maxVotes // ✅ USED HERE
          },
          x:{ display:false }
        }
      }
    });

  }

 },100);
}
// DELETE
confirmDelete(id:string){
 this.deleteId.set(id);
 this.confirmType.set('delete');
 this.confirmMessage.set('Are you sure you want to delete this poll permanently?');
 this.showConfirm.set(true);
}
chartPopup = signal<any>(null);
showChartPopup(event:any, opt:any){

  let x = event.clientX || 0;
  let y = event.clientY || 0;

  const popupWidth = 180;
  const popupHeight = 120;

  // prevent overflow right
  if(x + popupWidth > window.innerWidth){
    x = window.innerWidth - popupWidth - 10;
  }

  // prevent overflow bottom
  if(y + popupHeight > window.innerHeight){
    y = window.innerHeight - popupHeight - 10;
  }

  this.chartPopup.set({
    x,
    y,
    voters: opt.voters || [],
    text: opt.text
  });
}
getVoterName(v:any){
  // adjust depending on your backend
  return v.email || v.name || v.username || JSON.stringify(v);
}

hideChartPopup(){
  this.chartPopup.set(null);
}
// EXPORT

// NAV
createPoll(){
 this.router.navigate(['/create']);
}

goBack(){
 this.router.navigate(['/']);
}

// AUTH
logout(){
 this.authApi.logout();
 this.router.navigate(['/auth/login']);
}

// CONFIRMATIONS
confirmLogout(){
  this.confirmType.set('logout');
  this.confirmMessage.set('Are you sure you want to logout?');
  this.showConfirm.set(true);
}

confirmExit(){
  this.confirmType.set('exit');
  this.confirmMessage.set('Are you sure you want to exit?');
  this.showConfirm.set(true);
}

closeConfirm(){
  this.showConfirm.set(false);
}

async handleConfirm() {
  const type = this.confirmType();

  const returnToPresenter = localStorage.getItem('returnToPresenter');

  if (type === 'logout') {
    this.authApi.logout();

    if (returnToPresenter) {
  localStorage.removeItem('returnToPresenter');
  this.router.navigateByUrl(returnToPresenter);
}  else {
      this.router.navigate(['/']); // normal users → landing
    }
  }

  if (type === 'exit') {
    if (returnToPresenter) {
      this.router.navigateByUrl(returnToPresenter);
    } else {
      this.router.navigate(['/']); // normal users → landing
    }
  }

  if (type === 'delete' && this.deleteId()) {
    try {
      await this.pollApi.deletePoll(this.deleteId()!);

      this.polls.set(
        this.polls().filter(p => p._id !== this.deleteId())
      );
    this.pollDeletedMessage.set('Poll deleted successfully!');
    setTimeout(() => this.pollDeletedMessage.set(''), 5000); 
    } catch (e) {
      console.error('Delete failed', e);
    }
  }

  this.showConfirm.set(false);
}
}