import { Migration } from "@mikro-orm/migrations"

export class Migration20261203201843 extends Migration {
  override name = "Migration20261203201843"

  override up(): void | Promise<void> {
    this.addSql(
      `create table "accounts" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "email" varchar(255) not null, "hashed_password" varchar(255) not null, "deleted_at" timestamptz null, primary key ("id"));`
    )
    this.addSql(
      `create unique index "accounts_email_active_unique" on "accounts" ("email") where "deleted_at" is null;`
    )

    this.addSql(
      `create table "resources" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "name" varchar(255) not null, "description" varchar(255) not null, primary key ("id"));`
    )
    this.addSql(`create index "resources_name_index" on "resources" ("name");`)
    this.addSql(
      `alter table "resources" add constraint "resources_name_unique" unique ("name");`
    )

    this.addSql(
      `create table "bookings" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "account_id" uuid not null, "resource_id" uuid not null, "start_date" timestamptz not null, "end_date" timestamptz not null, "cancelled_at" timestamptz null, primary key ("id"));`
    )
    this.addSql(
      `create index "bookings_account_id_index" on "bookings" ("account_id");`
    )
    this.addSql(
      `create index "bookings_resource_id_index" on "bookings" ("resource_id");`
    )
    this.addSql(
      `alter table "bookings" add constraint "bookings_timeslot_valid" check ("end_date" > "start_date");`
    )

    this.addSql(
      `create table "sessions" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "account_id" uuid not null, "user_agent" varchar(255) not null, "expired_at" timestamptz not null, "destroyed_at" timestamptz null, primary key ("id"));`
    )
    this.addSql(
      `create index "sessions_account_id_index" on "sessions" ("account_id");`
    )
    this.addSql(
      `create index "sessions_expired_at_index" on "sessions" ("expired_at");`
    )

    this.addSql(
      `alter table "bookings" add constraint "bookings_resource_id_foreign" foreign key ("resource_id") references "resources" ("id") on delete cascade;`
    )

    this.addSql(
      `alter table "sessions" add constraint "sessions_account_id_foreign" foreign key ("account_id") references "accounts" ("id") on delete cascade;`
    )
  }
}
