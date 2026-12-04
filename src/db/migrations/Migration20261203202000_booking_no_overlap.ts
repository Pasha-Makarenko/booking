import { Migration } from "@mikro-orm/migrations"

export class Migration20261203202000 extends Migration {
  override name = "Migration20261203202000"

  override up() {
    this.addSql(`create extension if not exists btree_gist;`)
    this.addSql(
      `alter table "bookings" add constraint "bookings_no_overlap" exclude using gist ("resource_id" with =, tstzrange("start_date", "end_date") with &&) where ("cancelled_at" is null);`
    )
  }

  override down() {
    this.addSql(`alter table "bookings" drop constraint "bookings_no_overlap";`)
  }
}
