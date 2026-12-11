# Vision Draft

Turning scattered requirements into actionable project plans.

Vision Draft is an AI-powered requirement-to-development planning workspace. Upload requirement documents or paste raw notes, then generate structured project proposals, Mermaid diagrams, implementation-ready task context, and RAG-style document chat from one dashboard.

![Project Status](https://img.shields.io/badge/status-hackathon%20mvp-orange)
![License](https://img.shields.io/badge/license-MIT-blue)

## Overview

This full-stack application combines a polished Next.js frontend with a FastAPI backend to streamline requirement analysis and proposal generation. It is built for the IBM Hackathon 2026 as a hackathon-ready MVP with a strong demo flow.

## Production

| Service | Source | Live endpoint |
| --- | --- | --- |
| Next.js frontend | [frontend/](frontend/) | [Open Vision Draft](https://ai-document-generator-alpha.vercel.app) |
| FastAPI backend | [backend/](backend/) | [API](https://ai-document-generator-backend.vercel.app) · [Interactive API docs](https://ai-document-generator-backend.vercel.app/docs) |

Both Vercel projects deploy from `main` in this repository. The backend stores project data in Neon Free PostgreSQL and calls OpenRouter for extraction, chat, and embeddings. Merge a pull request into `main`, then check that the production domain serves the merge commit. See the [deployment guide](DEPLOYMENT.md).

### Key Capabilities

- **Intelligent Document Processing**: Upload requirements in various formats (TXT, PDF, DOCX)
- **AI-Powered Extraction**: Automatically extract and structure project requirements
- **Proposal Generation**: Generate comprehensive technical proposals with timelines, architecture, and scope
- **Interactive Diagrams**: Auto-generate Mermaid diagrams for system architecture, user flows, and data models
- **RAG-Based Chat**: Ask questions about your documents using retrieval-augmented generation
- **Multi-Project Management**: Organize and manage multiple projects with separate document collections

## Architecture

The browser sends uploaded files and authenticated requests to FastAPI. Pasted text is converted to a TXT file before upload. FastAPI stores document text, extraction results, diagrams, and chat history in Neon PostgreSQL.

For **Generate Plan**, the backend splits document text into chunks, calls OpenRouter to embed them, then extracts structured requirements and builds Mermaid diagrams. The frontend displays the resulting proposal. For **Chat**, the backend uses pgvector to find relevant document excerpts and sends them to the chat model with the question.

## Features

### 🔐 Authentication & User Management
- Secure user registration and login
- JWT-based authentication
- Session management with 24-hour token expiration
- Protected routes and API endpoints

### 📁 Project Management
- Create and organize multiple projects
- Project-level document collections
- Delete projects with confirmation
- Track processing status per project

### 📄 Document Processing Pipeline
1. **Upload**: Drag-and-drop or paste text (auto-converts to file)
2. **Embeddings**: Generate vector embeddings for semantic search
3. **Extraction**: AI extracts structured requirements (30-60 seconds)
4. **Diagrams**: Auto-generate 4 types of Mermaid diagrams
5. **Proposal**: Generate comprehensive technical proposal

### 📊 Interactive Diagrams
- **System Architecture**: High-level system design and components
- **User Flow**: User journey and interaction patterns
- **Development Workflow**: Development stages and processes
- **Data Model**: Database schema and entity relationships
- Zoom, pan, and fullscreen controls
- Export as PNG or SVG

### 📝 Proposal Generation
Automatically generated sections:
- Project overview and objectives
- Functional and non-functional requirements
- Feature breakdown with priorities
- Technical architecture and stack
- Project timeline and milestones
- Business process analysis
- Scope definition (in/out of scope)
- Risk assessment and open questions
- User flow documentation

### 💬 RAG-Powered Chat
- Ask questions about your uploaded documents
- Context-aware responses using vector similarity search
- Chat history per project
- Markdown formatting support
- Requires documents and embeddings to be processed

### 📤 Export Capabilities
- Export proposals as Markdown
- Export proposals as PDF and Word
- Download diagrams as images
- Export chat history

## Quick Start

Open the [production dashboard](https://ai-document-generator-alpha.vercel.app/dashboard) to use the deployed app. To run the frontend locally against the hosted API, use Node.js 20.9 or later. From the repository root, set this value in `frontend/.env.local` before starting Next.js. The API client has a legacy fallback URL, so set the variable explicitly.

```dotenv
NEXT_PUBLIC_API_BASE_URL=https://ai-document-generator-backend.vercel.app
```

```bash
cd frontend
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). To run the backend locally as well, follow the [backend settings](DEPLOYMENT.md#backend-settings), start FastAPI from `backend/`, and set the frontend URL to `http://localhost:8000` before restarting Next.js. Requests to the hosted API use the production database and the team's OpenRouter credits.

## Demo Workflow

1. Register or sign in, select **New**, create a project, and open it.
2. Choose **Upload Files** for a TXT, PDF, or DOCX file, or use **Paste Text** and select **Upload as Document**.
3. Select **Generate Plan**. When it finishes, open **Proposal** to read the extracted requirements and **Diagrams** to inspect the four generated diagrams.
4. Open **Chat** and ask about a detail from the uploaded document.

## 🛠 Tech Stack

### Backend
- **Framework**: FastAPI (see [pinned dependencies](backend/requirements.txt))
- **Language**: Python
- **Database**: Neon PostgreSQL 17 with pgvector
- **AI**: OpenRouter
- **Authentication**: JWT (python-jose)
- **ORM**: SQLAlchemy with the psycopg2 driver

### Frontend
- **Framework**: Next.js 16 (App Router)
- **UI Library**: React 19
- **Language**: TypeScript 5
- **Styling**: TailwindCSS 4
- **Motion**: Framer Motion 12
- **Diagrams**: Mermaid.js 11.4
- **Markdown**: react-markdown 9.0
- **Export**: html2canvas, jsPDF, docx, file-saver
- **Date Handling**: date-fns 4.1

## Configuration and Deployment

| Backend setting | Production value or source |
| --- | --- |
| `DATABASE_URL` | Pooled TLS connection string for the Neon database `doc_generator_db` |
| `SECRET_KEY` | Persistent JWT signing secret |
| `OPENAI_API_KEY` | Team's OpenRouter API key |
| `OPENAI_BASE_URL` | `https://openrouter.ai/api/v1` |
| `OPENAI_MODEL` | `openai/gpt-6-luna` for extraction and chat |
| `OPENAI_EMBEDDING_MODEL` | `openai/text-embedding-3-small` for the database's 1536-dimensional vectors |
| `DEBUG` | `false` |

Store credentials in the backend Vercel project's environment settings, or in the ignored `backend/.env` for local development. Only the API base URL belongs in the frontend. The [deployment guide](DEPLOYMENT.md) covers database initialization, the Production and Preview settings, and how to verify a release from `main`.

## 🐛 Troubleshooting

### Common Issues

**Backend won't start**
- Verify PostgreSQL is running
- Check database connection string in `.env`
- Ensure pgvector extension is installed
- For a new, empty database, follow the [one-time schema setup](DEPLOYMENT.md#neon-database). The schema script drops existing application tables.

**Frontend can't connect to backend**
- Verify `NEXT_PUBLIC_API_BASE_URL` in `.env.local`
- Check backend is running on correct port
- Restart frontend dev server after changing env vars

**Extraction takes too long**
- Normal extraction time: 30-60 seconds
- Check the OpenRouter key, credits, and model IDs
- Verify model supports JSON mode
- Check backend logs for errors

**Diagrams not rendering**
- Ensure extraction completed successfully
- Check browser console for Mermaid errors
- Verify diagram content is valid Mermaid syntax

**Chat not working**
- Upload documents first
- Process embeddings before chatting
- Complete extraction before using chat
- Check that documents were uploaded successfully

## ⚠️ Known Limitations (Hackathon MVP)

### Security
- JWT tokens stored in localStorage (not httpOnly cookies)
- No token refresh mechanism
- Basic error handling without comprehensive retry logic
- No rate limiting implemented

### Features
- No real-time collaboration
- No document versioning
- No undo/redo functionality
- Limited file format support
- No batch operations
- No offline support

### Performance
- No pagination for large datasets
- No lazy loading for chat history
- No caching strategy for API responses
- Large diagrams may impact browser performance

### Data
- No automated backup/restore
- No data migration tools
- No export beyond proposals and diagrams

## 🤝 Contributing

This is a hackathon MVP project. For production use, consider:

**Security Enhancements**
- Implement httpOnly cookie authentication
- Add token refresh mechanism
- Implement rate limiting
- Add CSRF protection
- Conduct security audit

**Feature Improvements**
- Add real-time collaboration (WebSockets)
- Implement document versioning
- Add more file format support
- Implement batch operations
- Add offline support with service workers

**Performance Optimizations**
- Implement pagination
- Add lazy loading
- Implement caching strategy
- Optimize large diagram rendering
- Add CDN for static assets

**Testing & Quality**
- Add unit tests (pytest, Jest)
- Add integration tests
- Add e2e tests (Playwright)
- Implement CI/CD pipeline
- Add code coverage reporting

**Monitoring & Analytics**
- Add error tracking (Sentry)
- Implement analytics
- Add performance monitoring
- Set up logging infrastructure
- Create admin dashboard

## 📄 License

MIT License - See LICENSE file for details

## 🙏 Acknowledgments

- Built for IBM Hackathon 2026
- Powered by OpenRouter for generation and embeddings, and Neon for document storage and retrieval
- UI components inspired by modern design systems
- Mermaid.js for diagram rendering

## 📞 Support

For issues and questions:
1. Check documentation in respective README files
2. Review troubleshooting sections
3. Check API documentation for endpoint details
4. Verify environment variables are configured correctly
5. Review backend logs for API errors

## 🔗 Quick Links

- [Backend Source Code](backend/)
- [Hosted Backend API Docs](https://ai-document-generator-backend.vercel.app/docs)
- [Frontend README](frontend/README.md)
- [Frontend API Documentation](frontend/API_DOCUMENTATION.md)
- [Deployment Guide](DEPLOYMENT.md)
- [Backend API Docs](http://localhost:8000/docs) (when running locally)

---

**Built for IBM Hackathon 2026**

*Turning scattered requirements into actionable project plans*
