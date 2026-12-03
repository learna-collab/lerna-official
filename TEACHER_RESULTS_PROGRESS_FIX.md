# Teacher Results Assessment: Progress and Subject Card Fix

## What changed

- Result rows now track CA and examination entry separately. A score of `0` is still a valid entered score when the teacher deliberately supplies it. Progress reaches completion only when both CA and examination fields have been entered.
- Untouched assessment cells remain unentered and no longer count toward subject or overall completion percentages.
- The result API persists and returns `is_entered`; batch summaries and averages ignore untouched rows.
- The editable workspace still includes every enrolled student, even before any scores have been entered.
- Result submission is blocked until all expected student/subject records have both CA and exam scores entered.
- Subject cards wrap long subject names and expose the full name on hover.

## Backend migration

Run from the backend directory after backing up the database:

```bash
uv run alembic upgrade head
```

No seeding is required.

## Existing records

The migration marks legacy records as entered when at least one score is non-zero, a teacher comment exists, or the batch was already approved/published. In editable legacy batches, a zero CA or zero exam field without a comment is treated as untouched because the old schema did not record whether that particular zero was explicitly entered. New records no longer have this ambiguity. If a teacher genuinely recorded zero for an older editable field, they can re-enter that zero after migration.
