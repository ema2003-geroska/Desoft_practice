# PulseLive – Real-Time Audience Engagement Platform

PulseLive is a full-stack real-time web application designed for interactive audience engagement through live polling, voting, and analytics visualization. The system allows users to participate in live sessions and receive instant updates using WebSocket communication.

The project is currently under active development, including improvements in **data mining and engagement analysis features** to better understand user interaction patterns and enhance real-time insights.

---

##  Key Features

- Real-time live voting and polling system
- Instant updates using WebSockets (Socket.IO)
- Participant tracking and session management
- Analytics dashboard with live engagement statistics
- Responsive and modern UI (Angular)
- RESTful API architecture for scalability
- Real-time synchronization between users and server

---

##  Data Mining & Analytics (Work in Progress)

PulseLive is being extended with data mining capabilities to analyze user engagement patterns, including:

- Voting behavior analysis over time
- Peak engagement detection during live sessions
- User interaction frequency tracking
- Aggregated session-based analytics
- Foundation for future AI-based engagement prediction

---

##  Tech Stack

**Frontend:**
- Angular
- TypeScript
- HTML5, CSS3

**Backend:**
- Node.js
- Express.js
- Socket.IO

**Database:**
- MongoDB

**Other Tools & Concepts:**
- REST APIs
- WebSockets
- Git & GitHub
- Real-time systems architecture

---

##  System Architecture

- Angular frontend communicates with backend via REST APIs
- Socket.IO enables real-time bidirectional communication
- Node.js + Express handle server logic and event broadcasting
- MongoDB stores polls, users, and analytics data
- Modular structure for scalability and future enhancements

---

##  Screenshots

### Landing Page Screen
![Landing Page Screen](screenshots/landing-page.png)

### Create Session Page
![Create Session Page](screenshots/create-session.png)

### Create Poll Page
![Create Poll Page](screenshots/create-poll.png)

### Create Session Page
![Create Session Page](screenshots/create-session.png)

### Share QR-code Page
![Share QR-code Page](screenshots/share-qrcode.png)

### User (Room) Page
![User (Room) Page](screenshots/room-option-comment-submit.png)

### Presenter Real-Time Page
![Presenter Real-Time Page](screenshots/presenter-votes-realtime.png)

### Presenter Options Page
![Presenter Options Page](screenshots/presenter-view-realtime.png)

### Saved Polls Page
![Saved Polls Page](screenshots/saved-polls.png)


# Clone repository
git clone https://github.com/ema2003-geroska/Desoft_practice

# Backend setup
cd backend
npm install
npm start

# Frontend setup
cd frontend
npm install
ng serve

# Future Improvements
- AI-based engagement prediction system
- Advanced data mining dashboard with ML insights
- Multi-session and multi-host support
- Redis integration for scaling real-time events
- Authentication & role-based access control
- Performance optimization for large-scale audiences

# Author
Ema Gjeroska
LinkedIn: https://www.linkedin.com/in/emageroska/?isSelfProfile=false