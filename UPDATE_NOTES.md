# Lerna frontend follow-up update

- Teacher result editing merges currently assigned class subjects with existing saved result records. Newly added subjects display with blank score cells without overwriting previously entered scores.
- Class names are sorted alphabetically in class dropdowns and class lists throughout the frontend.
- The school-admin student directory displays both active and deactivated students. Admins can deactivate active students or permanently remove either active or deactivated students from the school. Permanent removal preserves historical records.
- Student results now show class, academic session, term, publication date, colour-coded summary cards, grade badges and the principal/head-teacher remark.
- The class result review page allows school admins to save a principal/head-teacher remark for each student after approval.
- School settings allow changing the administrator's display name, the principal/head-teacher name shown on report cards, and the school logo. The logo is used on downloadable report cards.

Deploy this frontend together with the matching updated backend. Keep the existing `.env` file and do not replace project environment settings.


## Teacher results subject visibility fix

See `TEACHER_RESULTS_SUBJECT_FIX.md` in the package root. The teacher subject list now combines class curriculum mappings and direct teacher assignments; view mode also includes unscored class subjects.

## Student result presentation and school preferences

- School admins can save a school-wide preference to show or hide class positions on student results. The preference is applied to the student results page, student dashboard, and downloadable report cards.
- School admins can upload or replace an official school stamp (PNG, JPG or WEBP, up to 5 MB). The backend appends the saved stamp to downloadable report cards.
- The teacher result workspace stores the server-issued draft batch ID after the first save, updates that exact batch on later saves, and refreshes the grid from saved data.
- Historical subject records with the same visible name are mapped onto the current class subject in the teacher workspace so old duplicate IDs do not create duplicate subject tabs or hide previously saved CA/exam entries.
- Draft submission and rejected-result resubmission now follow separate valid state transitions.
