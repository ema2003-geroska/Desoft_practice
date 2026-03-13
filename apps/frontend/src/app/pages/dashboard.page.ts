import { Component, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import Chart from 'chart.js/auto';
import { Router } from '@angular/router';
import { AuthApiService } from '../core/auth-api.service';

@Component({
 standalone: true,
 imports: [CommonModule],
 template: `

<div class="page">
<div class="dashboard">

<h1>My Polls</h1>

<div class="pollGrid">

@for(poll of polls(); track poll._id){

<div class="pollCard">

<div class="pollHeader">
<h3>{{poll.question}}</h3>
<span class="sessionCode">Session: {{poll.sessionCode}}</span>
</div>

<canvas id="chart-{{poll._id}}" height="80"></canvas>

<div class="pollStats">

<div class="stat">
<span class="statLabel">Votes</span>
<b>{{poll.totalVotes}}</b>
</div>

<div class="stat">
<span class="statLabel">Participants</span>
<b>{{poll.participants}}</b>
</div>

</div>

<div class="pollActions">

<button (click)="viewPoll(poll._id)">
View Results
</button>

<button (click)="exportPDF(poll._id)">
Export PDF
</button>

</div>

</div>

}
</div>
<div class="dashboardHeader">

<button class="logoutBtn" (click)="logout()">Logout</button>
<button class="logout" (click)="logout()">Exit</button>
</div>
@if(polls().length === 0){

<div class="emptyState">

<div class="logoPulse">PulseLive</div>

<h2>No polls yet</h2>

<p class="muted">
You haven't created any polls yet.
Start engaging your audience in seconds.
</p>

<div class="actions">

<button (click)="createPoll()">
Create your first poll
</button>

<button (click)="goBack()">
← Back
</button>

</div>

</div>

}
@else{

<div class="pollGrid">

@for(p of polls(); track p._id){

<!-- poll card -->

}

</div>

}

</div>
</div>
`,
styles: [`

.dashboard{
padding:40px;
max-width:1100px;
margin:auto;
}

.pollCard{
padding:18px;
border-radius:18px;
background:rgba(255,255,255,0.06);
border:1px solid rgba(255,255,255,0.14);
backdrop-filter:blur(10px);
transition:.2s;
}

.pollCard:hover{
transform:translateY(-4px);
border-color:rgba(124,92,255,0.6);
}

.pollHeader{
font-size:16px;
margin-bottom:10px;
}

.pollMeta{
font-size:13px;
opacity:0.8;
display:grid;
gap:4px;
}

.votes{
margin-top:4px;
font-weight:800;
color:#7c5cff;
}

.actions{
display:flex;
gap:8px;
margin-top:14px;
}

button{
flex:1;
padding:8px;
border-radius:10px;
font-weight:800;
border:1px solid rgba(124,92,255,0.6);
background:rgba(124,92,255,0.18);
cursor:pointer;
}

.logout{
background:#ff5c7a;
border:none;
color:white;
padding:6px 12px;
border-radius:10px;
font-weight:700;
}
.empty{
text-align:center;
margin-top:60px;
opacity:.9;
}

.link{
color:#7c5cff;
cursor:pointer;
font-weight:800;
}
button.ghost{
background:transparent;
border-color:rgba(255,255,255,0.2);
}
.emptyState{
text-align:center;
margin-top:80px;
max-width:420px;
margin-left:auto;
margin-right:auto;
}

.logoPulse{
font-size:28px;
font-weight:900;
color:#7c5cff;
margin-bottom:10px;
}

.muted{
opacity:.7;
margin-bottom:20px;
}

.actions{
display:flex;
gap:10px;
justify-content:center;
}

.primary{
background:#7c5cff;
border:none;
color:white;
padding:10px 16px;
border-radius:12px;
font-weight:800;
cursor:pointer;
}

.secondary{
background:rgba(255,255,255,0.08);
border:1px solid rgba(255,255,255,0.18);
padding:10px 16px;
border-radius:12px;
cursor:pointer;
}

.dashboardHeader{
display:flex;
justify-content:space-between;
align-items:center;
margin-bottom:20px;
}
.pollGrid{
display:grid;
grid-template-columns:repeat(auto-fill,minmax(320px,1fr));
gap:20px;
}

.pollCard{
padding:20px;
border-radius:18px;
background:rgba(255,255,255,0.06);
border:1px solid rgba(255,255,255,0.12);
backdrop-filter:blur(10px);
transition:.2s;
}

.pollCard:hover{
transform:translateY(-3px);
box-shadow:0 10px 30px rgba(0,0,0,0.4);
}

.pollHeader h3{
margin:0;
font-size:18px;
}

.sessionCode{
font-size:12px;
opacity:.6;
}

.pollStats{
display:flex;
justify-content:space-between;
margin-top:15px;
}

.stat{
text-align:center;
}

.statLabel{
display:block;
font-size:11px;
opacity:.6;
}

.pollActions{
display:flex;
gap:10px;
margin-top:16px;
}

.pollActions button{
flex:1;
padding:8px;
border-radius:10px;
border:none;
font-weight:700;
background:#7c5cff;
color:white;
cursor:pointer;
}

.pollActions button:last-child{
background:#3ecf8e;
}

.logoutBtn{
background:#ff5c7a;
border:none;
color:white;
padding:6px 14px;
border-radius:10px;
font-weight:800;
cursor:pointer;
}
`]
})
export class DashboardPage implements OnInit {

polls = signal<any[]>([]);

async ngOnInit(){

 const token = localStorage.getItem('token');

 const res = await fetch('/api/polls/my',{
  headers:{
   Authorization:'Bearer '+token
  }
 });

 const data = await res.json();

 this.polls.set(data.polls);
 this.renderCharts();

}
constructor(
  private router: Router,
  private authApi: AuthApiService
){}

viewPoll(id:string){
 this.router.navigate(['/dashboard/poll',id]);
}
renderCharts(){

 setTimeout(()=>{

  for(const poll of this.polls()){

   const canvas = document.getElementById(
     `chart-${poll._id}`
   ) as HTMLCanvasElement;

   if(!canvas) continue;

   new Chart(canvas,{
     type:'bar',
     data:{
       labels: poll.options.map((o:any)=>o.text),
       datasets:[{
         data: poll.options.map((o:any)=>o.votes || 0),
         backgroundColor:'#7c5cff'
       }]
     },
     options:{
       plugins:{ legend:{ display:false }},
       scales:{
         y:{ display:false },
         x:{ display:false }
       }
     }
   });

  }

 },100);

}

exportPDF(id:string){
 window.open(`http://localhost:3000/api/export/${id}`);
}

formatDate(date:string){
 return new Date(date).toLocaleDateString();
}

createPoll(){
this.router.navigate(['/create']);
}

goBack(){
 this.router.navigate(['/']);
}

logout(){

this.authApi.logout();

this.router.navigate(['/auth/login']);

}
}