from django.db import migrations, models


def convert_duration_to_float(apps, schema_editor):
    """
    Convert the old JSON/JSONB duration field to a float.

    PostgreSQL requires explicit conversion.
    SQLite skips this conversion because its migration
    engine handles the subsequent AlterField operation.
    """
    connection = schema_editor.connection

    if connection.vendor != "postgresql":
        return

    with connection.cursor() as cursor:
        cursor.execute("""
            ALTER TABLE media_mediaasset
            ALTER COLUMN duration DROP NOT NULL;
        """)

        cursor.execute("""
            ALTER TABLE media_mediaasset
            ALTER COLUMN duration TYPE double precision
            USING (
                CASE
                    WHEN duration IS NULL THEN NULL

                    WHEN jsonb_typeof(duration) = 'number'
                        THEN (duration::text)::double precision

                    WHEN jsonb_typeof(duration) = 'array'
                         AND jsonb_array_length(duration) > 0
                         AND jsonb_typeof(duration->0) = 'number'
                        THEN (duration->>0)::double precision

                    WHEN jsonb_typeof(duration) = 'array'
                         AND jsonb_array_length(duration) = 0
                        THEN NULL

                    ELSE NULL
                END
            );
        """)


class Migration(migrations.Migration):

    dependencies = [
        ("media", "0003_alter_mediaasset_media_id_and_more"),
    ]

    operations = [
        migrations.RunPython(
            convert_duration_to_float,
            migrations.RunPython.noop,
        ),

        migrations.AlterField(
            model_name="mediaasset",
            name="duration",
            field=models.FloatField(
                null=True,
                blank=True,
            ),
        ),
    ]