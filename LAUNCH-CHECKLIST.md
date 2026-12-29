# HOSA+ launch checklist

For the January launch. Do these in order. Nothing here needs coding.

## 0. See what each event gets (5 minutes)

- [ ] Open **Officers > Event tools**. It lists every event and its tools. Press **Try it** on a few to use the app the way those members will, then press "Back to" at the top.

## 1. Check it yourself (10 minutes)

Test these on a real iPhone and a real Android phone, because a computer can't:

- [ ] **Speech Coach:** allow the camera and microphone, record 30 seconds, and watch it back.
- [ ] **Event Lab > CPR Rhythm Trainer:** allow motion, then push on a pillow and check it counts.
- [ ] **Judge Mode:** get judged by a second person on their own phone.
- [ ] **Live Arena:** host on a computer and join from two phones.

Then:

- [ ] Log in and open each page in the menu.
- [ ] **Officers > Notes:** post a note, turn on "Show to students", then check it appears in **Chapter News** (or **My Team** for team events). Delete it after.
- [ ] Ask a second officer to log in and confirm they can see your officer-only notes.
- [ ] **Scenario Lab:** finish one case and check the score stays after you refresh.
- [ ] Open the site on your phone.

## 2. Sign up without email (2 minutes, do this before anyone else signs up)

The app doesn't send emails. Members get in right after signing up, and you handle forgotten passwords.

- [ ] In Supabase, open **Authentication > Sign In / Providers > Email**, turn off **Confirm email**, and save.
- [ ] Have a friend make an account. They should land on the event picker right away.
- [ ] Practice a reset: **Officers > Students > Reset password** gives you a code. Your friend taps "Forgot password?", types it, and picks a new password.

Only the lead officer can make reset codes. Check who's asking first, because the code opens that person's account. If you ever forget your own password, reset it in Supabase under **Authentication > Users**.

## 2b. Lock it down (10 minutes)

The app blocks students from seeing or changing each other's work. These parts only you can do:

- [ ] **Delete old Google AI keys.** The app doesn't use Google anymore. Open **aistudio.google.com > API keys** and delete the ones you made for HOSA+.
- [ ] Turn on **two-step login** for GitHub, Supabase, Vercel, and OpenRouter. Anyone who gets into one of those can control the app.
- [ ] Use a long password for your own HOSA+ account that you don't use anywhere else. You're the lead officer, so your account can do the most.
- [ ] Once everyone has joined, open **Officers > Students** and press **Close sign-ups**. Open it again whenever someone new needs in.
- [ ] Only make people officers if you trust them. Officers can see every member's name, email, and progress.

## 3. Ask your advisor to look it over

- [ ] Is it OK for students to use this with their personal email? (The app doesn't accept school emails.)
- [ ] Are the study cards, patient cases, and project steps right for your events? The official HOSA guidelines are linked in the app and always win.
- [ ] What are your state's upload deadlines for presentation events? Add them in **Officers > Upcoming events** and show them to students.

## 4. Try it with a small group first (1 week)

- [ ] Pick 3 to 5 students, with at least one presentation event and one team event.
- [ ] Ask: What confused you? What broke? What would make you open it again tomorrow?

## 5. Share it with the chapter

- [ ] Post a welcome note with "Show to students" on.
- [ ] Tell team events how to link up: open **My Team**, read your code to a teammate, and they type it. That's all. They now share their project, a to-do list, and one-tap judging.
- [ ] Send the link. Tell students to sign up with a **personal email, not their school one**, and to choose their event carefully, since it locks.
- [ ] Each week, open **Officers > Missions** and press "Fill in events for me", or write your own.
- [ ] Under the missions, **Message for your group chat** writes your weekly update for you. Edit it, copy it, and paste it.
- [ ] Ask members to open **My Planner > Get reminders on your phone**. The app doesn't send emails, so this is how they get reminded.
- [ ] At each meeting, open **Officers > Meetings** and show the check-in code on the projector. Finish with a round of **Live Arena**. No phones allowed? Print **Paper quizzes** on the same page.
- [ ] In late January and again in mid-February, set up **Mock States** so everyone gets judged before March.
- [ ] After a few days, open **Officers > Students** and use "No event yet" and "Chose an event, not started" to find people who need help.

## Good to know

- **AI limit:** the whole chapter shares 50 AI questions a day, and each student gets 5. Flashcards, tests, Event Lab, Virtual Patients, Judge Mode, Speech Coach, and the project builders don't use them.
- **Supabase can pause:** free projects can pause after about a week with no activity. If the app says it can't connect, log in to Supabase and press Resume.
- **Who can join:** while sign-ups are open, anyone with the link can make an account. If you see someone in **Officers > Students** who isn't in your chapter, press **Remove account**. It deletes their work for good, so check the name first.
- **Student privacy:** the downloaded student list has names and emails. Don't share it, and delete it when you're done.
