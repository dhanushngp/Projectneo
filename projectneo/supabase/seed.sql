-- Seed a default certificate template (admin can edit later)
insert into public.certificate_templates (name, template_html)
values (
  'Neo Classic',
  '<div style="font-family: ui-sans-serif, system-ui; padding: 48px; border: 12px solid #7C3AED; border-radius: 18px;">
    <div style="font-size: 14px; color: #334155;">ProjectNeo Certificate</div>
    <div style="font-size: 40px; font-weight: 800; margin-top: 10px;">Certificate of Completion</div>
    <div style="margin-top: 24px; font-size: 16px; color: #0f172a;">This certifies that</div>
    <div style="margin-top: 6px; font-size: 28px; font-weight: 700;">{{student_name}}</div>
    <div style="margin-top: 18px; font-size: 16px; color: #0f172a;">has successfully completed</div>
    <div style="margin-top: 6px; font-size: 22px; font-weight: 700;">{{course_title}}</div>
    <div style="margin-top: 8px; font-size: 14px; color: #334155;">Source: YouTube playlist {{playlist_id}}</div>
    <div style="display:flex; gap: 24px; margin-top: 32px; align-items:flex-end;">
      <div>
        <div style="font-size: 12px; color:#334155;">Issued</div>
        <div style="font-size: 14px; font-weight:600;">{{issued_date}}</div>
      </div>
      <div style="margin-left:auto; text-align:right;">
        <div style="font-size: 12px; color:#334155;">Verification Code</div>
        <div style="font-size: 14px; font-weight:700; letter-spacing: 1px;">{{verification_code}}</div>
      </div>
    </div>
  </div>'
)
on conflict do nothing;

update public.admin_settings
set active_template_id = (select id from public.certificate_templates order by created_at asc limit 1)
where id = 1 and active_template_id is null;

