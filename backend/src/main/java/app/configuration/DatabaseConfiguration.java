package app.configuration;

import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;

@Configuration
public class DatabaseConfiguration {
    @Bean
    JdbcTemplate jdbcTemplate(javax.sql.DataSource source) {
        var jdbc = new JdbcTemplate(source);
        jdbc.setQueryTimeout(15);
        return jdbc;
    }
}
