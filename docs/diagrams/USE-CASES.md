# Use Case Model

## Actors
- Librarian: maintains collection and membership; manages checkout and returns.
- Visitor: views public dashboard and searches collection.

## Use cases
- UC-01 View collection.
- UC-02 Search collection by title, author or ISBN.
- UC-03 Register, edit or remove a book.
- UC-04 Register a member.
- UC-05 Check out an available book.
- UC-06 Return an active loan.
- UC-07 View dashboard statistics.

## Use case diagram (PlantUML)
```plantuml
@startuml
left to right direction
actor Visitor
actor Librarian
rectangle "Library Desk" {
  usecase "View collection" as UC1
  usecase "Search books" as UC2
  usecase "Register / edit / remove book" as UC3
  usecase "Register member" as UC4
  usecase "Check out book" as UC5
  usecase "Return book" as UC6
  usecase "View dashboard statistics" as UC7
}
Visitor --> UC1
Visitor --> UC2
Librarian --> UC1
Librarian --> UC2
Librarian --> UC3
Librarian --> UC4
Librarian --> UC5
Librarian --> UC6
Librarian --> UC7
@enduml
```

## Activity diagram: circulation
```plantuml
@startuml
start
:Choose book and member;
if (Both exist?) then (yes)
  if (Book available?) then (yes)
    :Create active loan;
    :Mark book unavailable;
    :Show checkout confirmation;
  else (no)
    :Show conflict message;
  endif
else (no)
  :Show not-found response;
endif
stop
@enduml
```
