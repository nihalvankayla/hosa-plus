# HOSA+ launch checklist

For the January launch. Do these in order. Nothing here needs coding.

## 1. Check it yourself (10 minutes)

- [ ] Log in and open each page in the menu.
- [ ] **Officers > Notes:** post a note, turn on "Show to students", then check it appears in **Collaborators**. Delete it after.
- [ ] Ask a second officer to log in and confirm they can see your officer-only notes.
- [ ] **Scenario Lab:** finish one case and check the score stays after you refresh.
- [ ] Open the site on your phone.

## 2. Turn on password reset emails (20 minutes)

Until this is done, students who forget their password are stuck. Use a chapter email account, not your personal one.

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

- [ ] Test it: log out, choose "Forgot password?", and use your own email. Check spam too.

## 3. Ask your advisor to look it over

- [ ] Is it OK for students to use this with their school or personal email?
- [ ] Are the study cards, patient cases, and project steps right for your events? The official HOSA guidelines are linked in the app and always win.
- [ ] What are your state's upload deadlines for presentation events? Add them in **Officers > Upcoming events** and show them to students.

## 4. Try it with a small group first (1 week)

- [ ] Pick 3 to 5 students, with at least one presentation event and one team event.
- [ ] Ask: What confused you? What broke? What would make you open it again tomorrow?

## 5. Share it with the chapter

- [ ] Post a welcome note with "Show to students" on.
- [ ] Send the link and tell students to choose their event carefully, since it locks.
- [ ] After a few days, open **Officers > Students** and use "No event yet" and "Chose an event, not started" to find people who need help.

## Good to know

- **AI limit:** the whole chapter shares 50 AI questions a day, and each student gets 5. Flashcards, tests, Scenario Lab, and projects don't use them.
- **Supabase can pause:** free projects can pause after about a week with no activity. If the app says it can't connect, log in to Supabase and press Resume.
- **Student privacy:** the downloaded student list has names and emails. Don't share it, and delete it when you're done.
