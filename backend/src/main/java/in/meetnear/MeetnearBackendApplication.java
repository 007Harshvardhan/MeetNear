package in.meetnear;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.ConfigurationPropertiesScan;
import org.springframework.scheduling.annotation.EnableScheduling;

/**
 * MeetNear modular monolith. Each top-level package is a module (auth, users, catalog, audit, …)
 * that talks to other modules only through their public services — never their repositories.
 */
@SpringBootApplication
@ConfigurationPropertiesScan
@EnableScheduling
public class MeetnearBackendApplication {

	public static void main(String[] args) {
		SpringApplication.run(MeetnearBackendApplication.class, args);
	}
}
