CREATE SCHEMA IF NOT EXISTS shows;

CREATE TABLE IF NOT EXISTS shows.listings (
    id integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    headliner text NOT NULL,
    support_act_1 text,
    support_act_2 text,
    venue text NOT NULL,
    city text NOT NULL,
    show_date date NOT NULL,
    published_at timestamptz
);
