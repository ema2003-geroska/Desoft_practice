import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { Router } from '@angular/router';
import { AuthApiService } from '../core/auth-api.service';
import { PollApiService } from '../core/poll-api.service';

@Component({
 standalone: true,
 imports: [CommonModule],
 template: `

<div class="page">
  <div class="dashboard">

   <div class="topBar">

  <div class="welcomeText">
    Welcome, {{ userEmail }} 👋
  </div>

  <h1>My Polls</h1>

  <div class="topActions">
    <button class="logoutBtn" (click)="confirmLogout()">Logout</button>
    <button class="exitBtn" (click)="confirmExit()">Exit</button>
  </div>

</div>

    @if(polls().length === 0){

      <div class="emptyState">
        <h2>No polls yet</h2>
        <p class="muted">Create your first interactive poll 🚀</p>
        <button class="createBtn" (click)="createPoll()">Create Poll</button>
      </div>

    } @else {

      <div class="pollGrid">

        @for(poll of polls(); track poll._id){

          <div class="pollCard">

            <!-- HEADER -->
            <div class="pollHeader">
              <h3>{{poll.question}}</h3>
              <span class="sessionCode">Session code: {{poll.sessionCode}}</span>
            </div>

            <!-- OPTIONS -->
            <div class="options">
              @for(opt of poll.options; track opt.text; let i = $index){
         <div class="optionRow">
  <span class="optionText">{{opt.text}}</span>
  <span class="optionVotes">{{opt.votes || 0}}</span>
</div>

@if(poll.options.length > 2 && i !== poll.options.length - 1){
    <div class="progress">
    <div 
      class="progressFill"
      [style.width.%]="getPercentage(opt.votes, poll.totalVotes)">
    </div>
  </div>
}

              }
            </div>
<div class="chartHint">
  Hover on chart to see who voted.
</div>
            <!-- CHART -->
            <canvas id="chart-{{poll._id}}" height="80"></canvas>

            <!-- ACTIONS -->
            <div class="pollActions">
           <button class="deleteBtn" (click)="confirmDelete(poll._id)">Delete</button>
            </div>

          </div>

        }

      </div>

    }

    <!-- CONFIRM MODAL -->
    @if(showConfirm()){
      <div class="modalBackdrop">
        <div class="modal">
          <h3>{{confirmMessage()}}</h3>

          <div class="modalActions">
            <button class="yesBtn" (click)="handleConfirm()">Yes</button>
            <button class="noBtn" (click)="closeConfirm()">No</button>
          </div>
        </div>
      </div>
    }
  @if(chartPopup()){
      <div 
        class="chartPopup"
        [style.left.px]="chartPopup().x + 10"
        [style.top.px]="chartPopup().y + 10"
      >
        <b>{{chartPopup().text}}</b>

        @if(chartPopup().voters.length){
          @for(v of chartPopup().voters; track v){
          <div>{{ getVoterName(v) }}</div>}
        } @else {
          <div>No votes</div>
        }
      </div>
    }
  </div>
</div>
`,
styles: [`
.topBar{
display:flex;
justify-content:center;
align-items:center;
position:relative;
margin-bottom:20px;
}

.topBar h1{
text-align:center;
}

.topActions{
position:absolute;
right:0;
display:flex;
gap:10px;
}


.pollGrid{
display:grid;
grid-template-columns:repeat(auto-fill,minmax(320px,1fr));
gap:20px;
}

.pollCard{
  background:#0f172a;
  padding:18px;
  border-radius:18px;
  box-shadow:0 10px 30px rgba(0,0,0,.4);
  transition:.25s;
  display:flex;
  flex-direction:column;
  min-height: 420px; 
}
.chartPopup{
  position:fixed;
  background:#020617;
  border:1px solid rgba(23, 12, 72, 0.1);
  padding:10px;
  border-radius:10px;
  font-size:12px;
  z-index:999;
  pointer-events:none;
  min-width:160px;
}

.pollCard:hover{
transform:translateY(-4px);
}
.welcomeText{
  position:absolute;
  left:20px;             
  font-size:20px;
  opacity:.8;
  max-width:none;
  overflow:hidden;
  overflow:visible;
  white-space:nowrap;
}
.pollHeader h3{
margin:0;
font-size:18px;
}
.chartHint{
  font-size:11px;
  opacity:.5;
  text-align:center;
  margin-bottom:4px;
}

.sessionCode{
font-size:12px;
opacity:.6;
}

.options{
 margin:12px 0;
 display:flex;
 flex-direction:column;
 gap:6px;

 max-height:180px;   
 overflow-y:auto;
 padding-right:4px;
}
.options::-webkit-scrollbar{
  width:6px;
}

.options::-webkit-scrollbar-thumb{
  background:#334155;
  border-radius:6px;
}

.optionRow{
background:#1e293b;
padding:8px 10px;
border-radius:10px;
display:flex;
justify-content:space-between;
}

.votes{
opacity:.7;
}

.comments{
margin-top:12px;
}

.comment{
background:#1e293b;
padding:6px 10px;
border-radius:8px;
margin-top:5px;
font-size:13px;
}

.pollStats{
display:flex;
justify-content:space-between;
margin-top:10px;
}

.pollActions{
display:flex;
gap:10px;
margin-top:12px;
}

.pollActions button{
flex:1;
padding:8px;
border-radius:10px;
border:none;
background:#7c5cff;
color:white;
cursor:pointer;
}

.deleteBtn{
background:#ef4444;
}

.logoutBtn{
background:#ff5c7a;
padding:10px 14px;
border-radius:10px;
border:none;
color:white;
}

.exitBtn{
background:transparent;
border:1px solid rgba(255,255,255,.2);
padding:10px 14px;
border-radius:10px;
color:white;
}
.optionRow{
  background:#1e293b;
  padding:8px 10px;
  border-radius:10px;
  display:flex;
  justify-content:space-between;
  align-items:center;
}

.optionText{
  overflow:hidden;
  text-overflow:ellipsis;
}

.optionVotes{
  font-weight:600;
  opacity:.8;
}

/* MODAL */
.modalBackdrop{
position:fixed;
top:0;
left:0;
width:100%;
height:100%;
background:rgba(0,0,0,.6);
display:flex;
justify-content:center;
align-items:center;
}

.modal{
background:#0f172a;
padding:20px;
border-radius:16px;
text-align:center;
width:300px;
}

.modalActions{
display:flex;
justify-content:center;
gap:10px;
margin-top:15px;
}

.yesBtn{
background:#7c5cff;
border:none;
padding:8px 14px;
border-radius:8px;
color:white;
}

.noBtn{
background:#334155;
border:none;
padding:8px 14px;
border-radius:8px;
color:white;
}
.progress{
height:6px;
background:#1e293b;
border-radius:6px;
margin-top:4px;
overflow:hidden;
}

.progressFill{
height:100%;
background:linear-gradient(90deg,#7c5cff,#6fd3ff);
}

.emptyState{
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 300px; /* adjust if needed */
  text-align: center;
  gap: 12px;
}

.emptyState h2{
  margin:0;
  font-size:24px;
}

.emptyState p{
  margin:0;
  opacity:.7;
}

.emptyState .createBtn{
  margin-top:10px;
}
`]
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
 this.confirmMessage.set('Are you sure you want to delete this poll?');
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
    } catch (e) {
      console.error('Delete failed', e);
    }
  }

  this.showConfirm.set(false);
}
}