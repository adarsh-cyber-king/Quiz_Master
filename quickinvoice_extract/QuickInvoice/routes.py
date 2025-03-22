import logging

logger = logging.getLogger(__name__)

from flask import Blueprint, render_template, redirect, url_for, flash, request
from flask_login import login_user, logout_user, login_required, current_user
from app import db
from models import User, Subject, Chapter, Quiz, Question, Score
from forms import LoginForm, RegisterForm, SubjectForm, ChapterForm, QuizForm, QuestionForm
from datetime import datetime, timedelta


# Blueprints
auth_bp = Blueprint('auth', __name__)
admin_bp = Blueprint('admin', __name__)
user_bp = Blueprint('user', __name__)

# Root route
@auth_bp.route('/')
def index():
    if current_user.is_authenticated:
        logger.debug(f"Authenticated user accessing root. Is admin: {current_user.is_admin}")
        return redirect(url_for('admin.dashboard' if current_user.is_admin else 'user.user_dashboard'))
    return redirect(url_for('auth.login'))

# Auth routes
@auth_bp.route('/login', methods=['GET', 'POST'])
def login():
    logger.debug("Login route accessed")
    if current_user.is_authenticated:
        logger.debug(f"User already authenticated, redirecting to {'admin' if current_user.is_admin else 'user'} dashboard")
        return redirect(url_for('admin.dashboard' if current_user.is_admin else 'user.user_dashboard'))

    form = LoginForm()
    if form.validate_on_submit():
        logger.debug(f"Login form submitted with email: {form.email.data}")
        user = User.query.filter_by(email=form.email.data).first()
        if user and user.check_password(form.password.data):
            login_user(user)
            logger.info(f"User {user.email} logged in successfully. Is admin: {user.is_admin}")
            next_page = 'admin.dashboard' if user.is_admin else 'user.user_dashboard'
            logger.debug(f"Redirecting to {next_page}")
            return redirect(url_for(next_page))
        logger.warning("Invalid login attempt")
        flash('Invalid email or password')
    return render_template('auth/login.html', form=form)

@auth_bp.route('/register', methods=['GET', 'POST'])
def register():
    if current_user.is_authenticated:
        return redirect(url_for('user.user_dashboard'))

    form = RegisterForm()
    if form.validate_on_submit():
        user = User(
            email=form.email.data,
            username=form.username.data,
            full_name=form.full_name.data,
            qualification=form.qualification.data,
            dob=form.dob.data
        )
        user.set_password(form.password.data)
        db.session.add(user)
        db.session.commit()
        flash('Registration successful')
        return redirect(url_for('auth.login'))
    return render_template('auth/register.html', form=form)

@auth_bp.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('auth.login'))

# Admin routes
@admin_bp.route('/dashboard')
@login_required
def dashboard():
    logger.debug("Admin dashboard accessed")
    if not current_user.is_admin:
        logger.warning(f"Non-admin user {current_user.email} attempted to access admin dashboard")
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    try:
        subjects = Subject.query.all()
        total_users = User.query.filter_by(is_admin=False).count()
        total_quizzes = Quiz.query.count()
        logger.info(f"Admin dashboard loaded successfully for {current_user.email}")
        return render_template('admin/dashboard.html', 
                             subjects=subjects, 
                             total_users=total_users, 
                             total_quizzes=total_quizzes)
    except Exception as e:
        logger.error(f"Error loading admin dashboard: {e}")
        flash('Error loading dashboard data')
        return render_template('admin/dashboard.html', subjects=[], total_users=0, total_quizzes=0)

@admin_bp.route('/subjects', methods=['GET', 'POST'])
@login_required
def subjects():
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    form = SubjectForm()
    if form.validate_on_submit():
        try:
            subject = Subject(name=form.name.data, description=form.description.data)
            db.session.add(subject)
            db.session.commit()
            flash('Subject added successfully')
            return redirect(url_for('admin.subjects'))
        except Exception as e:
            logger.error(f"Error adding subject: {e}")
            db.session.rollback()
            flash('Error adding subject. Please try again.')

    subjects = Subject.query.all()
    return render_template('admin/subjects.html', form=form, subjects=subjects)

@admin_bp.route('/subject/edit/<int:subject_id>', methods=['GET', 'POST'])
@login_required
def edit_subject(subject_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    subject = Subject.query.get_or_404(subject_id)
    form = SubjectForm(obj=subject)

    if form.validate_on_submit():
        subject.name = form.name.data
        subject.description = form.description.data
        db.session.commit()
        flash('Subject updated successfully')
        return redirect(url_for('admin.subjects'))

    return render_template('admin/edit_subject.html', form=form, subject=subject)

@admin_bp.route('/subject/delete/<int:subject_id>')
@login_required
def delete_subject(subject_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    subject = Subject.query.get_or_404(subject_id)
    db.session.delete(subject)
    db.session.commit()
    flash('Subject deleted successfully')
    return redirect(url_for('admin.subjects'))

@admin_bp.route('/manage_questions/<int:quiz_id>', methods=['GET', 'POST'])
@login_required
def manage_questions(quiz_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    quiz = Quiz.query.get_or_404(quiz_id)
    form = QuestionForm()

    if form.validate_on_submit():
        question = Question(
            quiz_id=quiz_id,
            question_text=form.question_text.data,
            option_1=form.option_1.data,
            option_2=form.option_2.data,
            option_3=form.option_3.data,
            option_4=form.option_4.data,
            correct_option=form.correct_option.data
        )
        db.session.add(question)
        try:
            db.session.commit()
            flash('Question added successfully')
        except Exception as e:
            db.session.rollback()
            logger.error(f"Error adding question: {e}")
            flash('Error adding question')
        return redirect(url_for('admin.manage_questions', quiz_id=quiz_id))

    questions = Question.query.filter_by(quiz_id=quiz_id).all()
    return render_template('admin/questions.html', quiz=quiz, questions=questions, form=form)

@admin_bp.route('/chapters', methods=['GET', 'POST'])
@login_required
def chapters():
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    form = ChapterForm()
    form.subject_id.choices = [(s.id, s.name) for s in Subject.query.all()]

    if form.validate_on_submit():
        chapter = Chapter(
            name=form.name.data,
            description=form.description.data,
            subject_id=form.subject_id.data
        )
        db.session.add(chapter)
        try:
            db.session.commit()
            flash('Chapter added successfully')
        except Exception as e:
            db.session.rollback()
            logger.error(f"Error adding chapter: {e}")
            flash('Error adding chapter')
        return redirect(url_for('admin.chapters'))

    chapters = Chapter.query.all()
    return render_template('admin/chapters.html', form=form, chapters=chapters)

@admin_bp.route('/chapter/edit/<int:chapter_id>', methods=['GET', 'POST'])
@login_required
def edit_chapter(chapter_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    chapter = Chapter.query.get_or_404(chapter_id)
    form = ChapterForm(obj=chapter)
    form.subject_id.choices = [(s.id, s.name) for s in Subject.query.all()]

    if form.validate_on_submit():
        chapter.name = form.name.data
        chapter.description = form.description.data
        chapter.subject_id = form.subject_id.data
        db.session.commit()
        flash('Chapter updated successfully')
        return redirect(url_for('admin.chapters'))

    return render_template('admin/edit_chapter.html', form=form, chapter=chapter)

@admin_bp.route('/chapter/delete/<int:chapter_id>')
@login_required
def delete_chapter(chapter_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    chapter = Chapter.query.get_or_404(chapter_id)
    db.session.delete(chapter)
    db.session.commit()
    flash('Chapter deleted successfully')
    return redirect(url_for('admin.chapters'))

@admin_bp.route('/quizzes', methods=['GET', 'POST'])
@login_required
def quizzes():
    if not current_user.is_admin:
        logger.warning(f"Non-admin user {current_user.email} attempted to access quizzes")
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    # Get all chapters with their subjects
    chapters = Chapter.query.join(Subject).all()

    if not chapters:
        flash('Please create at least one subject and chapter before creating a quiz')
        return redirect(url_for('admin.chapters'))

    form = QuizForm()
    form.chapter_id.choices = [(c.id, f"{c.subject.name} - {c.name}") for c in chapters]

    if form.validate_on_submit():
        try:
            hours = int(form.duration_hours.data or 0)
            minutes = int(form.duration_minutes.data or 0)
            if hours == 0 and minutes == 0:
                flash('Duration must be greater than 0')
                return redirect(url_for('admin.quizzes'))

            duration = timedelta(hours=hours, minutes=minutes)
            quiz = Quiz(
                chapter_id=form.chapter_id.data,
                date_of_quiz=form.date_of_quiz.data,
                time_duration=duration,
                remarks=form.remarks.data
            )
            db.session.add(quiz)
            db.session.commit()
            flash('Quiz added successfully')
            return redirect(url_for('admin.quizzes'))
        except (ValueError, TypeError) as e:
            logger.error(f"Error creating quiz - duration conversion failed: {e}")
            flash('Invalid duration format. Please enter valid numbers for hours and minutes.')
            return redirect(url_for('admin.quizzes'))
        except Exception as e:
            db.session.rollback()
            logger.error(f"Error adding quiz: {e}")
            flash('Error creating quiz. Please try again.')
            return redirect(url_for('admin.quizzes'))

    quizzes = Quiz.query.all()
    return render_template('admin/quizzes.html', form=form, quizzes=quizzes)

@admin_bp.route('/quiz/delete/<int:quiz_id>', methods=['POST'])
@login_required
def delete_quiz(quiz_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    quiz = Quiz.query.get_or_404(quiz_id)
    try:
        # Delete associated questions first
        Question.query.filter_by(quiz_id=quiz_id).delete()
        db.session.delete(quiz)
        db.session.commit()
        flash('Quiz deleted successfully')
    except Exception as e:
        logger.error(f"Error deleting quiz: {e}")
        db.session.rollback()
        flash('Error deleting quiz')

    return redirect(url_for('admin.quizzes'))

@admin_bp.route('/quiz/edit/<int:quiz_id>', methods=['GET', 'POST'])
@login_required
def edit_quiz(quiz_id):
    if not current_user.is_admin:
        flash('Access denied. Admin privileges required.')
        return redirect(url_for('user.user_dashboard'))

    quiz = Quiz.query.get_or_404(quiz_id)
    form = QuizForm()
    form.chapter_id.choices = [(c.id, f"{c.subject.name} - {c.name}") for c in Chapter.query.all()]

    if form.validate_on_submit():
        try:
            hours = int(form.duration_hours.data or 0)
            minutes = int(form.duration_minutes.data or 0)
            duration = timedelta(hours=hours, minutes=minutes)

            quiz.chapter_id = form.chapter_id.data
            quiz.date_of_quiz = form.date_of_quiz.data
            quiz.time_duration = duration
            quiz.remarks = form.remarks.data

            db.session.commit()
            flash('Quiz updated successfully')
            return redirect(url_for('admin.quizzes'))
        except (ValueError, TypeError) as e:
            logger.error(f"Error updating quiz - duration conversion failed: {e}")
            flash('Invalid duration format')
        except Exception as e:
            db.session.rollback()
            logger.error(f"Error updating quiz: {e}")
            flash('Error updating quiz')
    else:
        # Pre-populate form with existing quiz data
        form.chapter_id.data = quiz.chapter_id
        form.date_of_quiz.data = quiz.date_of_quiz
        form.duration_hours.data = quiz.time_duration.days * 24 + quiz.time_duration.seconds // 3600
        form.duration_minutes.data = (quiz.time_duration.seconds % 3600) // 60
        form.remarks.data = quiz.remarks

    return render_template('admin/edit_quiz.html', form=form, quiz=quiz)

@user_bp.route('/dashboard')
@login_required
def user_dashboard():
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))

    recent_scores = Score.query.filter_by(user_id=current_user.id).order_by(Score.time_stamp.desc()).limit(5)
    available_quizzes = Quiz.query.filter(Quiz.date_of_quiz >= datetime.now().date()).all()
    return render_template('user/dashboard.html', recent_scores=recent_scores, available_quizzes=available_quizzes)

@admin_bp.route('/api/admin/quiz-completion', methods=['GET'])
@login_required
def quiz_completion():
    if not current_user.is_admin:
        return {"error": "Unauthorized"}, 403

    total_quizzes = Quiz.query.count()
    completed_quizzes = Score.query.with_entities(Score.quiz_id).distinct().count()
    in_progress = 0  # Since we don't track in-progress state
    not_started = total_quizzes - completed_quizzes - in_progress

    return {"data": [completed_quizzes, in_progress, not_started]}

@admin_bp.route('/api/admin/subject-distribution', methods=['GET'])
@login_required
def subject_distribution():
    if not current_user.is_admin:
        return {"error": "Unauthorized"}, 403

    subjects = Subject.query.all()
    data = {
        "labels": [],
        "counts": []
    }

    for subject in subjects:
        quiz_count = Quiz.query.join(Quiz.chapter).filter(Chapter.subject_id == subject.id).count()
        data["labels"].append(subject.name)
        data["counts"].append(quiz_count)

    return data

@user_bp.route('/quiz/<int:quiz_id>')
@login_required
def take_quiz(quiz_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))

    quiz = Quiz.query.get_or_404(quiz_id)
    if quiz.date_of_quiz != datetime.now().date():
        flash('This quiz is only available on the scheduled date')
        return redirect(url_for('user.user_dashboard'))

    # Check if user has already taken this quiz
    existing_score = Score.query.filter_by(user_id=current_user.id, quiz_id=quiz_id).first()
    if existing_score:
        flash('You have already taken this quiz')
        return redirect(url_for('user.user_dashboard'))

    questions = Question.query.filter_by(quiz_id=quiz_id).all()
    if not questions:
        flash('This quiz has no questions yet')
        return redirect(url_for('user.user_dashboard'))

    return render_template('user/take_quiz.html', quiz=quiz, questions=questions)

@user_bp.route('/quiz/<int:quiz_id>/submit', methods=['POST'])
@login_required
def submit_quiz(quiz_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))

    quiz = Quiz.query.get_or_404(quiz_id)
    questions = Question.query.filter_by(quiz_id=quiz_id).all()
    
    score = 0
    for question in questions:
        answer = request.form.get(f'answer_{question.id}')
        if answer and int(answer) == question.correct_option:
            score += 1
    
    quiz_score = Score(
        user_id=current_user.id,
        quiz_id=quiz_id,
        total_questions=len(questions),
        total_scored=score
    )
    
    db.session.add(quiz_score)
    db.session.commit()
    
    flash(f'Quiz submitted successfully! You scored {score} out of {len(questions)}')
    return redirect(url_for('user.user_dashboard'))

@user_bp.route('/api/user/performance', methods=['GET'])
@login_required
def user_performance():
    if current_user.is_admin:
        return {"error": "Unauthorized"}, 403
        
    scores = Score.query.filter_by(user_id=current_user.id).order_by(Score.time_stamp.desc()).limit(5)
    data = {
        "labels": [],
        "scores": []
    }
    for score in scores:
        data["labels"].append(score.quiz.chapter.name)
        data["scores"].append((score.total_scored / score.total_questions) * 100)
    return data

@user_bp.route('/quiz/results/<int:score_id>')
@login_required
def view_results(score_id):
    if current_user.is_admin:
        return redirect(url_for('admin.dashboard'))
        
    score = Score.query.get_or_404(score_id)
    if score.user_id != current_user.id:
        flash('Access denied')
        return redirect(url_for('user.user_dashboard'))
        
    return render_template('user/results.html', score=score)