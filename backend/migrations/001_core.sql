CREATE TYPE user_role AS ENUM ('Student', 'Administration', 'Department staff');
CREATE TYPE ticket_status AS ENUM ('Submitted','Assigned','In progress','Resolved','Reopened','Closed');

CREATE TABLE departments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name text NOT NULL UNIQUE CHECK (btrim(name) <> '')
);

CREATE TABLE users (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  email text NOT NULL CHECK (btrim(email) <> ''),
  display_name text NOT NULL CHECK (btrim(display_name) <> ''),
  role user_role NOT NULL,
  department_id bigint REFERENCES departments,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((role = 'Department staff') = (department_id IS NOT NULL))
);
CREATE UNIQUE INDEX users_email ON users (lower(btrim(email)));

CREATE TABLE complaints (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  student_id bigint NOT NULL REFERENCES users,
  category text NOT NULL CHECK (category IN ('Furniture','Electrical','Plumbing','Air conditioning','Doors & windows','Other')),
  location varchar(110) NOT NULL CHECK (btrim(location) <> ''),
  description varchar(1000) NOT NULL CHECK (btrim(description) <> ''),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id,student_id)
);
CREATE INDEX student_tickets ON complaints (student_id,created_at DESC);

CREATE TABLE assignments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  complaint_id bigint NOT NULL REFERENCES complaints,
  department_id bigint NOT NULL REFERENCES departments,
  assigned_by bigint NOT NULL REFERENCES users,
  note varchar(800),
  assigned_at timestamptz NOT NULL DEFAULT now(),
  ended_at timestamptz CHECK (ended_at >= assigned_at)
);
CREATE UNIQUE INDEX current_assignment ON assignments (complaint_id) WHERE ended_at IS NULL;
CREATE INDEX department_queue ON assignments (department_id,assigned_at DESC) WHERE ended_at IS NULL;

CREATE TABLE attachments (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  complaint_id bigint NOT NULL UNIQUE REFERENCES complaints,
  uploaded_by bigint NOT NULL REFERENCES users,
  storage_key text NOT NULL UNIQUE CHECK (btrim(storage_key) <> ''),
  mime_type text NOT NULL CHECK (mime_type IN ('image/jpeg','image/png','image/webp')),
  size_bytes integer NOT NULL CHECK (size_bytes BETWEEN 1 AND 5242880),
  uploaded_at timestamptz NOT NULL DEFAULT now()
);

-- The latest event determines status. Replies may repeat the same status.
CREATE TABLE status_history (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  complaint_id bigint NOT NULL REFERENCES complaints,
  actor_id bigint NOT NULL REFERENCES users,
  status ticket_status NOT NULL,
  note text NOT NULL CHECK (btrim(note) <> ''),
  created_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
CREATE INDEX history_by_ticket ON status_history (complaint_id,created_at DESC,id DESC);

CREATE TABLE notifications (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  recipient_id bigint NOT NULL REFERENCES users,
  event_id bigint NOT NULL REFERENCES status_history,
  created_at timestamptz NOT NULL DEFAULT now(),
  read_at timestamptz CHECK (read_at >= created_at),
  UNIQUE (recipient_id,event_id)
);
CREATE INDEX unread_notifications ON notifications (recipient_id,created_at DESC) WHERE read_at IS NULL;

CREATE TABLE feedback (
  complaint_id bigint PRIMARY KEY,
  student_id bigint NOT NULL,
  rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment varchar(800),
  created_at timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (complaint_id,student_id) REFERENCES complaints(id,student_id)
);

CREATE VIEW ticket_summary AS
SELECT c.*, 'CC-' || c.id AS ticket_number, a.department_id,
       COALESCE(h.status,'Submitted'::ticket_status) AS status,
       COALESCE(h.created_at,c.created_at) AS updated_at
FROM complaints c
LEFT JOIN assignments a ON a.complaint_id=c.id AND a.ended_at IS NULL
LEFT JOIN LATERAL (
  SELECT status,created_at FROM status_history
  WHERE complaint_id=c.id ORDER BY created_at DESC,id DESC LIMIT 1
) h ON true;
