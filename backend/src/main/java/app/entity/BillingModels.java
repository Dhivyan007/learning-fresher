package app.entity;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class BillingModels {
    public record Customer(@NotBlank @Size(max=120) String name,
                           @NotBlank @Email @Size(max=254) String email) {}
    public record Item(@NotBlank @Size(max=180) String description,
                       @Min(1) @Max(10000) int quantity,
                       @NotNull @Positive @Digits(integer=8,fraction=2) BigDecimal price) {}
    public record Invoice(@Positive long customerId, @NotNull @FutureOrPresent LocalDate due,
                          @NotNull @DecimalMin("0") @DecimalMax("100") @Digits(integer=3,fraction=2) BigDecimal tax,
                          @NotEmpty @Size(max=100) List<@NotNull @Valid Item> items) {}
    public record Payment(@NotNull @Positive @Digits(integer=16,fraction=2) BigDecimal amount) {}
}
