--1.  All contacts of one company, sorted by last name.
SELECT first_name, last_name, email
FROM contacts 
WHERE organization_id = 'aaaaaaaa-0000-4000-8000-000000000111' 
    AND company_id = 'cccccccc-1000-4000-8000-000000000001' 
ORDER BY last_name, first_name;

--2.  Open pipeline value per stage for one organization (GROUP BY stage, SUM(value_paise), excluding won and lost).
SELECT stage, (SUM(value_paise)/100)::numeric(14,2) AS total_value_paise
FROM deals
WHERE organization_id = 'aaaaaaaa-0000-4000-8000-000000000111' 
    AND stage NOT IN ('won', 'lost')
GROUP BY stage
ORDER BY array_position(ARRAY['lead', 'qualified', 'proposal', 'negotiation'], stage);

--3.  Overdue tasks per user (JOIN users, WHERE due_at < now() AND done_at IS NULL).
SELECT u.name, COUNT(t.id) AS overdue_tasks
FROM users u
LEFT JOIN tasks t ON t.assignee_id = u.id 
    AND t.due_at < now() 
    AND t.done_at IS NULL
WHERE u.organization_id = 'aaaaaaaa-0000-4000-8000-000000000111'
GROUP BY u.id, u.name
ORDER BY overdue_tasks DESC, u.name;

--4.  Page 2 of companies, 10 per page (ORDER BY name LIMIT 2 OFFSET 2).
SELECT name from companies 
WHERE organization_id = 'aaaaaaaa-0000-4000-8000-000000000111'
ORDER BY name LIMIT 2 OFFSET 2;


--5.  Prove isolation: the same query for organization A never returns organization B's rows.
SELECT first_name, last_name
FROM contacts 
WHERE organization_id = 'aaaaaaaa-0000-4000-8000-000000000111'
    AND company_id = 'cccccccc-2000-4000-8000-000000000003';