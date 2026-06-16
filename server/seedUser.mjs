import bcrypt from "bcryptjs";
import { createUser, findUserByEmail } from "./db.mjs";
import { randomUUID } from "crypto";

async function run() {
  const email = "testuser@neuroplan.com";
  const password = "Password123";
  
  // Check if user already exists
  const existing = findUserByEmail(email);
  if (existing) {
    console.log("User already exists!");
    console.log("Email (User ID for login):", email);
    console.log("Password:", password);
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  
  try {
    const user = createUser({
      id: randomUUID(),
      name: "Test User",
      email: email,
      passwordHash: passwordHash,
      grade: "10th",
      subjects: ["Math", "Science"]
    });
    console.log("SUCCESS: User created successfully!");
    console.log("Email (User ID for login):", email);
    console.log("Password:", password);
    console.log("User details:", user);
  } catch (err) {
    console.error("Failed to create user:", err.message);
  }
}

run();
