package app.controller;

import app.entity.BillingModels.*;
import app.service.BillingService;
import jakarta.validation.Valid;
import java.security.Principal;
import java.util.Map;
import org.springframework.dao.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api")
public class BillingController {
    private final BillingService service;
    public BillingController(BillingService service) { this.service = service; }

    @GetMapping("/session")
    public Map<String,Object> session(Principal principal, CsrfToken token) {
        return Map.of("authenticated",principal != null,"token",token.getToken());
    }

    @GetMapping("/ledger")
    public Map<String,Object> ledger() { return service.ledger(); }

    @PostMapping("/customers")
    public long customer(@Valid @RequestBody Customer c) { return service.create(c); }

    @PostMapping("/invoices")
    public long invoice(@Valid @RequestBody Invoice i) { return service.issue(i); }

    @PostMapping("/invoices/{id}/payments")
    public void payment(@PathVariable long id, @Valid @RequestBody Payment p) { service.record(id,p); }

    @ExceptionHandler({DataIntegrityViolationException.class, IllegalArgumentException.class,
        EmptyResultDataAccessException.class})
    @ResponseStatus(HttpStatus.CONFLICT)
    public Map<String,String> conflict(Exception e) {
        String message = e instanceof DuplicateKeyException ? "Email already registered." :
            e instanceof IllegalArgumentException ? "Payment exceeds the outstanding balance." :
            "Check the customer, invoice and due date.";
        return Map.of("message",message);
    }
}
