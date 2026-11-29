# ReTrace — Java Backend Edition

CICS Department lost-and-found academic prototype. The existing React/TypeScript interface, images, CSS and original JSON database are preserved. The Node/Express backend has been replaced by Java 21, using the JDK HTTP server and Bouncy Castle scrypt library (bundled with licenses). No Maven or Spring Boot is required. The UI is still React/TypeScript, not Java. Confirm that your professor accepts this mixed-language architecture.

## Windows: run in VS Code

1. Extract this ZIP into a new folder. Do not overwrite your old project.
2. Install JDK 21 and Node.js 22 (22.12 or later), and reopen VS Code. Check `java -version`, `javac -version`, and `node -v` in the terminal.
3. Open the extracted ReTrace-Java folder in VS Code (File > Open Folder). You should see `package.json`, `start-java.cmd`, `backend`, `src`, and `data`.
4. Open a terminal (Terminal > New Terminal) and run:
   ```powershell
   .\start-java.cmd
   ```
   This compiles the Java source and starts the API on port 8080. Leave this terminal open.
5. Open a second terminal with the + button, and run:
   ```powershell
   npm.cmd install
   npm.cmd run dev
   ```
6. Open http://localhost:3000 in the browser. Leave both terminals running. To stop the servers, press Ctrl+C in each terminal.

The original admin email and existing password hash are retained. Use your original administrator password. For a local classroom demonstration only, if the original password is unknown, set a temporary override in the first PowerShell terminal **before** starting Java:

```powershell
$env:ADMIN_PASSCODE = Read-Host 'Temporary local admin password'
.\start-java.cmd
```

This override is not written into the database. Restart Java without the variable to use the original password. The backend reads process environment variables, not `.env` files. Existing login sessions are not carried over; sign in again. The original demo student login remains available for classroom testing.

## Where to find Java code for presentation

- `backend/src/com/retrace/ReTraceApplication.java`: API routing, reports, claims, approval, notifications, recovery receipts, CSV, analytics, and settings.
- `backend/src/com/retrace/Database.java`: JSON loading and atomic saving; record lookup.
- `backend/src/com/retrace/AuthService.java`: scrypt password hashing and verification compatible with the original Node backend, plus expiring session tokens.
- `backend/src/com/retrace/Item.java`: abstract item model, with encapsulated fields.
- `backend/src/com/retrace/LostItem.java`, `FoundItem.java`: subclasses override eligibility for ownership claims; demonstrates abstraction, inheritance and polymorphism.
- `backend/src/com/retrace/Json.java`: JSON parser and serializer.
- `src/components/`: original frontend screens and design.
- `vite.config.ts`: proxies `/api` requests to Java on port 8080.
- `data/retrace-db.json`: preserved original database; back up before running or sharing. Includes existing account records and password hashes. Do not publish this file publicly.

## Verification and limitations

Java 21 compilation succeeded. 33 HTTP API checks passed against a temporary copy of the database, covering public overview, student registration and login, demo sign-in, admin login with a temporary override, unauthorized access rejection, report submission and editing, admin approval, browsing/search, ownership claim, approval, pickup, recovery receipt, and dashboard/analytics/settings read endpoints. The original database was not changed by testing. Not every route, input edge case, original password or browser interaction was tested. Frontend dependency installation and browser testing could not be completed in the conversion environment because the npm registry was unreachable; run the instructions above on your PC and test the UI before submission.

This is a Java HTTP-server implementation, not Spring Boot. Monthly analytics now derive values from recorded data rather than hard-coded historical sample counts. Public recovery summaries omit identifying receipt details; full receipts remain available to authorized users. Session tokens are held in memory and expire after 12 hours or server restart. Some validation, wording, and workflow behavior differ from the original Express implementation; this is not a production security audit. The server binds locally; do not deploy it publicly without reviewing demo access, admin setup, CICS membership verification, authorization, data privacy, and input validation.
