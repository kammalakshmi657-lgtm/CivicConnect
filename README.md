# CivicConnect – Smart Civic Complaint & Resolution System

CivicConnect is a full-stack MERN web application that allows citizens to report civic issues in their local area and track the progress of their complaints.

The system provides a centralized platform where users can submit complaints related to roads, garbage, drainage, water supply, street lights, and other civic issues. Administrators can view all complaints and update their status.

---

## 🚀 Features

### 👤 User Features

- User registration and login
- Secure password hashing using bcrypt
- JWT-based authentication
- Submit civic complaints
- Select complaint category
- Add complaint description and location
- View submitted complaints
- Filter complaints by status
- View detailed complaint information
- Edit complaints
- Delete complaints
- Track complaint status

### 🛡️ Admin Features

- Secure admin login
- Role-based access control
- View all submitted complaints
- View complaint details
- Update complaint status
- Monitor complaint statistics
- Dashboard showing:
  - Pending complaints
  - In Progress complaints
  - Resolved complaints

### 🎨 UI Features

### Frontend

### Backend

- Node.js
- Express.js
- REST API
## Admin account setup

Public registration always creates a Citizen account. To initialize the first administrator, configure `ADMIN_NAME`, `ADMIN_EMAIL`, and a unique `ADMIN_PASSWORD` (at least 12 characters) in the private `backend/.env` file, then run `npm run seed:admin` from the `backend` directory. The seed command creates the account only if that email is unused; it does not promote or overwrite an existing citizen account. Do not commit `.env` or share its values.

Start the backend with `npm run dev` from `backend`, and start the frontend with `npm run dev` from `frontend`. Admins are redirected to `/admin`; citizens are redirected to `/dashboard`.

The protected admin APIs are mounted at `/api/admin` and provide MongoDB-backed overview statistics, paginated/filterable complaints, detail and assignment/status/classification actions, analytics, and administrator notifications. Signed-in users can retrieve their own assignment/status notifications through `/api/notifications`. Complaint status history remains available in citizen complaint tracking.
- JWT Authentication
- bcrypt

- Git
- VS Code
- MongoDB Atlas / MongoDB

---

│   ├── controllers/
│   │   ├── complaintController.js
│   │   └── userController.js
│   ├── models/
│   │   ├── Complaint.js
│   │   └── User.js
│   │   ├── complaintRoutes.js
│   │   └── userRoutes.js
│   │
├── frontend/
│   │   ├── components/
│   │   │   ├── ComplaintCard.jsx
│   │   │   ├── Navbar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── StatusBadge.jsx
│   │   │
│   │   ├── pages/
│   │   │   ├── Login.jsx
│   │   │   ├── Register.jsx
│   │   │   ├── UserDashboard.jsx
│   │   │   ├── CreateComplaint.jsx
│   │   │   ├── MyComplaints.jsx
│   │   │   ├── ComplaintDetails.jsx
│   │   │   └── AdminDashboard.jsx
│   │   │
│   │   ├── services/
│   │   │   └── api.js
│   │   │
│   │   ├── App.jsx
│   │   └── App.css
│   │
│   └── package.json
│
├── .gitignore
└── README.md
