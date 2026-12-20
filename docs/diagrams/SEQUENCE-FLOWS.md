# Sequence Diagrams

## Add a book
```plantuml
@startuml
actor Librarian
participant Dashboard
participant "Library API" as API
participant "JSON Store" as Store
Librarian -> Dashboard: Enter title, author and ISBN
Dashboard -> API: POST /api/books
API -> API: Validate required fields
API -> Store: Check ISBN uniqueness
Store --> API: No duplicate
API -> Store: Insert book
Store --> API: Saved book
API --> Dashboard: 201 Created
Dashboard --> Librarian: Show new book
@enduml
```

## Return a book
```plantuml
@startuml
actor Librarian
participant Dashboard
participant API
participant Store
Librarian -> Dashboard: Click Return
Dashboard -> API: POST /api/loans/{id}/return
API -> Store: Find loan
Store --> API: Loan
API -> API: Ensure not already returned
API -> Store: Set returnedAt and mark book available
API --> Dashboard: 200 OK
Dashboard --> Librarian: Refresh collection and loans
@enduml
```
