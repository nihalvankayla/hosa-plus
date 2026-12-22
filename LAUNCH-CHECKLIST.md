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

## 2. Turn on emails (20 minutes, do this before anyone else signs up)

The app emails every new member a link to finish signing up, and a code if they forget their password. Supabase's built-in email is only for testing: it can send to just the people on your Supabase team, a few an hour. Without this step, most of the chapter may not be able to get in.

Already done? In Supabase, open **Authentication > Emails > SMTP Settings**. If custom SMTP is on, skip to the checkboxes below.

Use a chapter email account, not your personal one.

1. In that Google account, turn on 2-Step Verification, then search the account settings for "App passwords" and create one called HOSA+. School accounts sometimes block this. If so, use a chapter Gmail account.
2. In Supabase, open your project, then **Authentication > Emails > SMTP Settings**, and turn on custom SMTP.
3. Fill in:
   - Sender email: the chapter email
   - Sender name: HOSA+
   - Host: `smtp.gmail.com`
   - Port: `465`
   - Username: the chapter email
   - Password: the app password from step 1. Type it only into Supabase. Never put it in a chat or a file.
4. In **Emails > Templates > Reset password**, use this message so students get a code:

   ```
   <h2>Your HOSA+ code</h2>
   <p>Enter this code in the app: <strong>{{ .Token }}</strong></p>
   <p>If you didn't ask for this, you can ignore it.</p>
   ```

- [ ] In **Authentication > Rate Limits**, raise emails per hour from 30 to 100, so a whole meeting can sign up at once.
- [ ] Test sign-up: have a friend who isn't on your Supabase team make an account with a **personal** email and tap the link they get.
- [ ] Test reset: log out, choose "Forgot password?", and use your own email. Check spam too.

## 3. Ask your advisor to look it over

- [ ] Is it OK for students to use this with their personal email? (The app doesn't accept school emails, because schools often block the sign-up message.)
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
- [ ] At each meeting, open **Officers > Meetings** and show the check-in code on the projector. Finish with a round of **Live Arena**.
- [ ] In late January and again in mid-February, set up **Mock States** so everyone gets judged before March.
- [ ] After a few days, open **Officers > Students** and use "No event yet" and "Chose an event, not started" to find people who need help.

## Good to know

- **AI limit:** the whole chapter shares 50 AI questions a day, and each student gets 5. Flashcards, tests, Event Lab, Virtual Patients, Judge Mode, Speech Coach, and the project builders don't use them.
- **Supabase can pause:** free projects can pause after about a week with no activity. If the app says it can't connect, log in to Supabase and press Resume.
- **Who can join:** anyone with the link can make an account. If you see someone in **Officers > Students** who isn't in your chapter, you can remove their account in Supabase under **Authentication > Users**.
- **Student privacy:** the downloaded student list has names and emails. Don't share it, and delete it when you're done.
