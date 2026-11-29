package com.retrace;
import java.io.*;
import java.nio.file.*;
import java.util.*;
import java.util.function.Predicate;
/** Persists records using the original JSON database, without silently replacing it. */
final class Database {
    private final Path path;
    final Map<String,Object> data;
   Database(Path path) throws IOException {
    this.path = path;

    if (!Files.exists(path)) {
        Files.createDirectories(path.toAbsolutePath().getParent());
        Files.copy(Path.of("database-template.json"), path);
    }

    data = object(Json.parse(Files.readString(path)));
}
    @SuppressWarnings("unchecked") static Map<String,Object> object(Object value) {
        return (Map<String,Object>)value;
    }
    @SuppressWarnings("unchecked") List<Map<String,Object>> list(String key) {
        return (List<Map<String,Object>>)data.get(key);
    }
    Map<String,Object> settings() {
        return object(data.get("settings"));
    }
    Map<String,Object> find(String key,String id) {
        return list(key).stream().filter(r->Objects.equals(r.get("id"),id)).findFirst().orElse(null);
    }
    List<Map<String,Object>> filter(String key,Predicate<Map<String,Object>> predicate) {
        return list(key).stream().filter(predicate).toList();
    }
    void save()throws IOException {
        Path temp=path.resolveSibling(path.getFileName()+".tmp");
        Files.writeString(temp,Json.write(data));
        try {
            Files.move(temp,path,StandardCopyOption.REPLACE_EXISTING,StandardCopyOption.ATOMIC_MOVE);
        } catch(AtomicMoveNotSupportedException e) {
            Files.move(temp,path,StandardCopyOption.REPLACE_EXISTING);
        }
    }
}
