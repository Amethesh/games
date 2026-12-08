# Copy answer keys and marks out of Google Forms

`AnswerKeys.gs` (with your form links in `Links.gs`) reads your Google Forms quizzes and writes a Google Sheet with one tab per form. Each tab lists every question with:
- its section, answer type and marks
- the choices and the correct answer(s)
- any feedback
- the names of its pictures

The pictures from the questions and choices are saved to a Drive folder. The script only **reads** the forms. It changes nothing and does not read anyone's responses.

## One-time setup (about 5 minutes)

1. Open **https://script.google.com** with the Google account that owns the forms and click **New project**. Rename it "10X answer keys" (click "Untitled project" at the top).
2. Delete the few lines already in `Code.gs`, then paste in all of `AnswerKeys.gs`.
3. Click **+** next to **Files**, choose **Script** and name it `Links`. Delete what's in it and paste in `Links.gs`.
4. Click the **gear (Project Settings)** on the left and tick **"Show 'appsscript.json' manifest file in editor"**.
5. Go back to the **Editor** (the `< >` icon). Open `appsscript.json`, replace everything in it with the contents of `appsscript.json` from this folder (it starts with `{` and ends with `}`, nothing else), and save (Ctrl+S / ⌘S).

The form links live in `Links`, so `Code.gs` can be replaced with a newer version without losing them.

## Each time

1. Open each form for **editing** and copy the address from the browser bar. It looks like `https://docs.google.com/forms/d/1AbC…/edit`. Don't use the link students get (it has `/d/e/` in it, or starts with `forms.gle`).
2. Paste the links into `FORMS` in the **Links** file, one per line, each in quotes and followed by a comma:
   ```js
   const FORMS = [
     'https://docs.google.com/forms/d/1AbC…/edit',
     'https://docs.google.com/forms/d/1XyZ…/edit',
   ];
   ```
3. Save, open **Code.gs** (the Run button only shows when a `.gs` file is open), choose **exportAnswerKeys** next to Run and press **Run**.
4. The first time, Google asks for permission:
   - Click **Review permissions** and choose your account.
   - Google warns "Google hasn't verified this app", because the script is your own. Click **Advanced**, then **Go to 10X answer keys (unsafe)**, then **Allow**.
   - It asks to see your forms (to read the questions and answer keys), create a spreadsheet and a Drive folder (for the results), and connect to an external service (the Google Forms API).
5. **Many forms?** Google stops a script after 6 minutes, so after about 4½ minutes the script saves its place and the log says "Done 9 of 20 forms. Press Run again to continue". Press **Run** again until it says **All done**. It carries on in the same spreadsheet. (To throw away a half-finished export, run `startOver`.)
6. A link that isn't a form, or a form your account can't open, doesn't stop the run: it's listed as **Skipped** in the **Summary** tab with the reason. Blank lines are ignored.
7. When it finishes, the **Execution log** at the bottom shows the links to the new spreadsheet and the pictures folder. They're also in your Google Drive, named "10X exams – answer keys …" and "10X exam images …".
8. Send the spreadsheet as an Excel file (**File → Download → Microsoft Excel**) and the pictures folder (right-click → **Download** gives a zip).

## If short-answer keys are missing

The **Summary** tab says whether every answer key was read. Choices and marks always come through. The accepted answers of **short-answer questions** need the Google Forms API, which some accounts can't use from a script without extra setup. If the Summary says "No (short answers missing)", use either way below.

**Option A (easiest, no setup): the API Explorer, once per form**
1. Open https://developers.google.com/workspace/forms/api/reference/rest/v1/forms/get
2. In the **Try this method** panel, put the form's ID in **formId**. The ID is the long part of the link between `/d/` and `/edit`.
3. Click **Execute** and sign in with the account that owns the form.
4. Copy the whole response (it starts with `{`), paste it into a text file named after the level, e.g. `Beginner.json`, and send the files.

**Option B: let the script use the Forms API**
1. Open https://console.cloud.google.com, create a project (any name) and note its **project number**.
2. In that project, open **APIs & Services → Library**, search for **Google Forms API** and click **Enable**.
3. Open **APIs & Services → OAuth consent screen**, choose **Internal** (Google Workspace) or **External**, and fill in the app name and your email. If you chose External, add your own address as a test user.
4. In the script, go to **Project Settings → Google Cloud Platform (GCP) Project → Change project**, enter the project number and confirm.
5. Run `exportAnswerKeys` again.

## What the columns mean

| Column | Meaning |
|---|---|
| Section | The form section the question is in |
| No. | Question number. A grid gets one number per row, because each row has its own answer and marks. |
| Answer type | Short answer, Paragraph, Multiple choice, Checkboxes, Drop-down, Multiple-choice grid, File upload … |
| Marks | Points for that question in the quiz |
| Choices | The options, in order. Options that are only a picture show as "Option 1", "Option 2" …, and their files are listed under Picture files. |
| Correct answer(s) | Every accepted answer, separated by `|` |
| Picture files | The files saved in the pictures folder, e.g. `form1-Q27-option2.png` is form 1, question 27, second option |
