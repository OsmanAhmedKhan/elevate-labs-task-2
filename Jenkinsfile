pipeline {
    agent any

    environment {
        DOCKERHUB_REPO = 'osmanahmedkhan/jenkins-cicd-demo-app'
        IMAGE_TAG_LATEST = "${DOCKERHUB_REPO}:latest"
        IMAGE_TAG_BUILD = "${DOCKERHUB_REPO}:build-${BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Build') {
            steps {
                sh """
                    docker build -t ${IMAGE_TAG_LATEST} -t ${IMAGE_TAG_BUILD} .
                """
            }
        }

        stage('Test') {
            steps {
                sh """
                    docker run --rm \
                        -v "${WORKSPACE}:/workspace" \
                        -w /workspace \
                        node:22-alpine \
                        node --test
                """
            }
        }

        stage('Deploy') {
            steps {
                withCredentials([usernamePassword(credentialsId: 'dockerhub-credentials', usernameVariable: 'DH_USER', passwordVariable: 'DH_TOKEN')]) {
                    sh """
                        echo "${DH_TOKEN}" | docker login -u "${DH_USER}" --password-stdin
                        docker push ${IMAGE_TAG_LATEST}
                        docker push ${IMAGE_TAG_BUILD}
                    """
                }
            }
        }
    }

    post {
        always {
            sh 'docker logout || true'
        }
        success {
            echo "Jenkins Pipeline #${BUILD_NUMBER} succeeded: built, tested, and deployed ${IMAGE_TAG_BUILD}."
        }
        failure {
            echo "Jenkins Pipeline #${BUILD_NUMBER} failed. Inspect the stage console logs for details."
        }
    }
}
