package com.retrace;

import java.io.*;
import java.nio.file.*;
import java.sql.*;
import java.util.*;
import java.util.function.Predicate;

final class Database {

    private final Path path;
    final Map<String, Object> data;

    private final String dbUrl = System.getenv("DB_URL");
    private final String dbUser = System.getenv("DB_USER");
    private final String dbPassword = System.getenv("DB_PASSWORD");

    Database(Path path) throws IOException {
        this.path = path;

        if (dbUrl != null && !dbUrl.isBlank()) {
            data = loadFromSupabase();
        } else {
            if (!Files.exists(path)) {
                Files.createDirectories(path.toAbsolutePath().getParent());
                Files.copy(Path.of("database-template.json"), path);
            }

            data = object(Json.parse(Files.readString(path)));
        }
    }

    private Connection connect() throws SQLException {
        return DriverManager.getConnection(
            dbUrl, dbUser, dbPassword
        );
    }

    private Map<String, Object> loadFromSupabase()
            throws IOException {

        try (Connection conn = connect()) {

            String seed = Files.readString(
                Path.of("database-template.json")
            );

            String insert = """
                INSERT INTO retrace_private.retrace_data (id, data)
                VALUES (1, CAST(? AS jsonb))
                ON CONFLICT (id) DO NOTHING
                """;

            try (PreparedStatement stmt =
                    conn.prepareStatement(insert)) {
                stmt.setString(1, seed);
                stmt.executeUpdate();
            }

            String query = """
                SELECT data FROM retrace_private.retrace_data
                WHERE id = 1
                """;

            try (PreparedStatement stmt =
                    conn.prepareStatement(query);
                 ResultSet rs = stmt.executeQuery()) {

                if (rs.next()) {
                    return object(Json.parse(rs.getString("data")));
                }
            }

            throw new IOException("Database record not found.");

        } catch (SQLException e) {
            throw new IOException(
                "Supabase connection failed.", e
            );
        }
    }

    @SuppressWarnings("unchecked")
    static Map<String, Object> object(Object value) {
        return (Map<String, Object>) value;
    }

    @SuppressWarnings("unchecked")
    List<Map<String, Object>> list(String key) {
        return (List<Map<String, Object>>) data.get(key);
    }

    Map<String, Object> settings() {
        return object(data.get("settings"));
    }

    Map<String, Object> find(String key, String id) {
        return list(key).stream()
            .filter(r -> Objects.equals(r.get("id"), id))
            .findFirst().orElse(null);
    }

    List<Map<String, Object>> filter(
            String key,
            Predicate<Map<String, Object>> predicate) {

        return list(key).stream()
            .filter(predicate).toList();
    }

    synchronized void save() throws IOException {

        if (dbUrl != null && !dbUrl.isBlank()) {

            String query = """
                UPDATE retrace_private.retrace_data
                SET data = CAST(? AS jsonb),
                    updated_at = NOW()
                WHERE id = 1
                """;

            try (Connection conn = connect();
                 PreparedStatement stmt =
                     conn.prepareStatement(query)) {

                stmt.setString(1, Json.write(data));

                if (stmt.executeUpdate() != 1) {
                    throw new IOException("Database record missing.");
                }

            } catch (SQLException e) {
                throw new IOException(
                    "Failed to save data to Supabase.", e
                );
            }

        } else {

            Path temp = path.resolveSibling(
                path.getFileName() + ".tmp"
            );

            Files.writeString(temp, Json.write(data));

            try {
                Files.move(temp, path,
                    StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
            } catch (AtomicMoveNotSupportedException e) {
                Files.move(temp, path,
                    StandardCopyOption.REPLACE_EXISTING);
            }
        }
    }
}