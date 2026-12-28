INSERT INTO departments (name)
VALUES ('Maintenance'),('Electrical'),('Plumbing'),('Housekeeping')
ON CONFLICT (name) DO NOTHING;
